import pg from "pg";
import { spawn, execFile } from "node:child_process";
import { promisify } from "node:util";
import { createWriteStream } from "node:fs";
import {
  chmod,
  mkdir,
  mkdtemp,
  open,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { pipeline } from "node:stream/promises";
import { mediaSources } from "./media-sources.mjs";
import { fileRecord, verifyBackup } from "./backup-files.mjs";

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: ["ignore", "ignore", "pipe"],
      ...options,
    });
    // Never forward database errors, connection strings or provider response bodies.
    child.stderr?.resume();
    child.once("error", () => reject(new Error("Backup command unavailable")));
    child.once("exit", (code) =>
      code === 0 ? resolve() : reject(new Error("Backup command failed")),
    );
  });
}
export function backupEndpoint(env) {
  const origin = new URL(env.BACKUP_ORIGIN);
  if (
    origin.protocol !== "https:" ||
    origin.pathname !== "/" ||
    origin.username ||
    origin.password ||
    origin.search ||
    origin.hash ||
    !/^[a-f0-9]{64}$/.test(env.BACKUP_TOKEN ?? "")
  )
    throw new Error("Invalid backup configuration");
  return origin.origin;
}
export async function backupRequest(env, path, options = {}) {
  const result = await fetch(backupEndpoint(env) + path, {
    ...options,
    headers: {
      Authorization: "Bearer " + env.BACKUP_TOKEN,
      ...options.headers,
    },
    redirect: "error",
    signal: AbortSignal.timeout(120_000),
  });
  if (!result.ok) {
    await result.body?.cancel();
    throw new Error("Private backup storage request failed");
  }
  return result;
}
export async function captureSnapshot(root, env) {
  const client = new pg.Client({
    host: env.PGHOST,
    port: Number(env.PGPORT),
    user: env.PGUSER,
    password: env.PGPASSWORD,
    database: env.PGDATABASE,
    ssl:
      env.TEST_DATABASE_IS_DISPOSABLE === "1" && env.PGHOST === "127.0.0.1"
        ? false
        : {
            rejectUnauthorized: true,
            ca: await readFile(env.PGSSLROOTCERT, "utf8"),
          },
    connectionTimeoutMillis: 30_000,
    query_timeout: 15 * 60_000,
  });
  await mkdir(root, { mode: 0o700 });
  const files = [];
  try {
    await client.connect();
    const version = await client.query("SHOW server_version_num");
    const server = Number(version.rows[0].server_version_num);
    const { stdout } = await promisify(execFile)(
      env.PG_DUMP_BIN ?? "pg_dump",
      ["--version"],
      { env, timeout: 30_000 },
    );
    const tool = stdout.match(/PostgreSQL\) (\d+)\.(\d+)/);
    if (
      !tool ||
      Number(tool[1]) !== Math.floor(server / 10000) ||
      Number(tool[2]) < server % 10000
    )
      throw new Error(
        "Use a pg_dump client from the server's major version with an equal or newer patch release",
      );
    await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    const {
      rows: [snapshot],
    } = await client.query("SELECT pg_export_snapshot() AS id");
    // The archive, media references and deletion ledger share one MVCC snapshot.
    // If a concurrent deletion removes a referenced object, fail and retry the
    // whole snapshot. Never mark an incomplete database/media pair successful.
    await run(
      env.PG_DUMP_BIN ?? "pg_dump",
      [
        "--format=custom",
        "--no-owner",
        "--schema=public",
        "--schema=auth",
        "--schema=storage",
        "--schema=extensions",
        "--schema=supabase_migrations",
        "--extension=pgcrypto",
        "--snapshot=" + snapshot.id,
        "--file",
        join(root, "database.dump"),
      ],
      { env },
    );
    await chmod(join(root, "database.dump"), 0o600);
    files.push(await fileRecord(root, "database.dump"));
    for (const source of mediaSources) {
      const { rows } = await client.query(
        `SELECT path FROM public.${source.table} WHERE ready ORDER BY path`,
      );
      for (const media of rows) {
        if (!/^[a-f0-9-]{36}\/[a-f0-9-]{36}\.webp$/.test(media.path))
          throw new Error("Unexpected backup media reference");
        const relative = source.directory + "/" + media.path;
        await mkdir(join(root, source.directory, media.path.split("/")[0]), {
          recursive: true,
          mode: 0o700,
        });
        const result = await backupRequest(
          env,
          "/media/" + source.bucket + "/" + media.path,
        );
        await pipeline(
          result.body,
          createWriteStream(join(root, relative), { mode: 0o600, flags: "wx" }),
        );
        files.push(await fileRecord(root, relative));
      }
    }
    const ledger = {};
    for (const [key, table] of [
      ["events", "tombstones"],
      ["accounts", "account_tombstones"],
      ["wishlists", "free_wishlist_tombstones"],
    ]) {
      ledger[key] = (
        await client.query(`SELECT * FROM public.${table} ORDER BY deleted_at`)
      ).rows;
    }
    await writeFile(
      join(root, "deletion-ledger.json"),
      JSON.stringify(ledger),
      { mode: 0o600 },
    );
    files.push(await fileRecord(root, "deletion-ledger.json"));
    await writeFile(
      join(root, "manifest.json"),
      JSON.stringify({
        version: 2,
        createdAt: new Date().toISOString(),
        files,
        note: "Consistent application database snapshot and all ready media. Restore on compatible Supabase with the newest deletion ledger and custom-link claims. Provider settings and encryption keys are held separately.",
      }),
      { mode: 0o600 },
    );
    await verifyBackup(root);
    await client.query("COMMIT");
    return files.length;
  } finally {
    await client.end();
  }
}
export async function publishArchive(file, env) {
  const id = Date.now() + "-" + randomUUID();
  const handle = await open(file, "r");
  const parts = [];
  try {
    for (let index = 0; ; index++) {
      const buffer = Buffer.alloc(20 * 1024 * 1024);
      const { bytesRead } = await handle.read(buffer);
      if (!bytesRead) break;
      if (index >= 40) throw new Error("Backup exceeds supported archive size");
      const body = buffer.subarray(0, bytesRead);
      const name = `part-${String(index).padStart(5, "0")}`;
      const sha256 = createHash("sha256").update(body).digest("hex");
      const path = `/snapshots/${id}/${name}`;
      const uploaded = await backupRequest(env, path, {
        method: "PUT",
        body,
        headers: {
          "Content-Type": "application/octet-stream",
          "X-Backup-Sha256": sha256,
        },
      });
      await uploaded.body?.cancel();
      const downloaded = await backupRequest(env, path);
      const hash = createHash("sha256");
      let length = 0;
      for await (const chunk of downloaded.body) {
        hash.update(chunk);
        length += chunk.length;
      }
      if (length !== bytesRead || hash.digest("hex") !== sha256)
        throw new Error("Stored backup verification failed");
      parts.push({ name, bytes: bytesRead, sha256 });
    }
    const completed = await backupRequest(
      env,
      `/snapshots/${id}/manifest.json`,
      {
        method: "PUT",
        body: JSON.stringify({ id, parts }),
        headers: { "Content-Type": "application/json" },
      },
    );
    await completed.body?.cancel();
    return id;
  } finally {
    await handle.close();
  }
}
async function main() {
  process.umask(0o077);
  const env = process.env;
  backupEndpoint(env);
  if (!/^age1[a-z0-9]{58}$/.test(env.BACKUP_AGE_RECIPIENT ?? ""))
    throw new Error("Missing backup encryption recipient");
  const root = await mkdtemp(join(tmpdir(), "wishfully-backup-"));
  try {
    let files;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        files = await captureSnapshot(join(root, "snapshot"), env);
        break;
      } catch {
        await rm(join(root, "snapshot"), { recursive: true, force: true });
      }
    }
    if (!files)
      throw new Error("Could not capture a complete database/media snapshot");
    const archive = join(root, "snapshot.tar.gz");
    await run("tar", ["-czf", archive, "-C", join(root, "snapshot"), "."]);
    const encrypted = archive + ".age";
    await run("age", [
      "-r",
      env.BACKUP_AGE_RECIPIENT,
      "-o",
      encrypted,
      archive,
    ]);
    const id = await publishArchive(encrypted, env);
    console.log(
      `Encrypted backup verified and stored: ${id}. Files: ${files}.`,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
if (process.argv[1]?.endsWith("/scheduled-backup.mjs")) {
  main().catch(() => {
    console.error(
      "BACKUP FAILED. Check credentials, database connectivity and private R2 storage. No incomplete snapshot was marked successful.",
    );
    process.exitCode = 1;
  });
}

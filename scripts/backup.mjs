import { createMediaStorage } from "../src/server/media-store.ts";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, chmodSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { mediaSources } from "./media-sources.mjs";
import { fileRecord, verifyBackup } from "./backup-files.mjs";
// Stop writers and scheduled jobs before invoking. This is a database + object snapshot,
// not a replacement for encrypted managed backups or a tested disaster-recovery service.
if (process.env.BACKUP_READ_ONLY_WINDOW !== "confirmed")
  throw new Error(
    "Stop app writers and cron, then set BACKUP_READ_ONLY_WINDOW=confirmed",
  );
if (!process.argv[2] || !process.env.BACKUP_DATABASE_URL)
  throw new Error("Provide destination directory and BACKUP_DATABASE_URL");
process.umask(0o077);
const destination = resolve(process.argv[2]);
if (existsSync(destination))
  throw new Error("Destination must not already exist");
mkdirSync(destination, { recursive: true, mode: 0o700 });
const url = new URL(process.env.BACKUP_DATABASE_URL);
const pgEnv = {
  ...process.env,
  PGHOST: url.hostname,
  PGPORT: url.port || "5432",
  PGUSER: decodeURIComponent(url.username),
  PGPASSWORD: decodeURIComponent(url.password),
  PGDATABASE: url.pathname.slice(1),
  PGSSLMODE: url.searchParams.get("sslmode") ?? "prefer",
};
execFileSync(
  "pg_dump",
  [
    "--format=custom",
    "--no-owner",
    "--schema=public",
    "--schema=auth",
    "--schema=storage",
    "--schema=extensions",
    "--schema=supabase_migrations",
    "--extension=pgcrypto",
    "--file",
    join(destination, "database.dump"),
  ],
  { env: pgEnv, stdio: ["ignore", "ignore", "pipe"] },
);
chmodSync(join(destination, "database.dump"), 0o600);
const c = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
);
const files = [await fileRecord(destination, "database.dump")];
for (const source of mediaSources) {
  for (let offset = 0; ; offset += 500) {
    const { data: media, error } = await c
      .from(source.table)
      .select("path,ready")
      .order("path")
      .range(offset, offset + 499);
    if (error) throw error;
    for (const m of media) {
      if (!/^[a-f0-9-]{36}\/[a-f0-9-]{36}\.webp$/.test(m.path))
        throw new Error("Unexpected media path");
      const { data, error: downloadError } = await createMediaStorage(
        c,
        process.env,
      )
        .from(source.bucket)
        .download(m.path);
      if (downloadError) {
        if (!m.ready) continue;
        throw downloadError;
      }
      mkdirSync(join(destination, source.directory, m.path.split("/")[0]), {
        recursive: true,
        mode: 0o700,
      });
      writeFileSync(
        join(destination, source.directory, m.path),
        Buffer.from(await data.arrayBuffer()),
        { mode: 0o600 },
      );
      files.push(
        await fileRecord(destination, source.directory + "/" + m.path),
      );
    }
    if (media.length < 500) break;
  }
}
const ledger = { events: [], accounts: [], wishlists: [] };
for (const [key, table] of [
  ["events", "tombstones"],
  ["accounts", "account_tombstones"],
  ["wishlists", "free_wishlist_tombstones"],
]) {
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await c
      .from(table)
      .select("*")
      .order("deleted_at")
      .order(key === "accounts" ? "user_id" : "slug")
      .range(offset, offset + 499);
    if (error) throw error;
    ledger[key].push(...data);
    if (data.length < 500) break;
  }
}
writeFileSync(
  join(destination, "deletion-ledger.json"),
  JSON.stringify(ledger),
  { mode: 0o600 },
);
files.push(await fileRecord(destination, "deletion-ledger.json"));
writeFileSync(
  join(destination, "manifest.json"),
  JSON.stringify(
    {
      version: 2,
      createdAt: new Date().toISOString(),
      files,
      note: "Application snapshot: public, auth, storage, extensions and supabase_migrations schemas. Restore with the newest independently retained deletion ledger. Same-version Supabase roles/extensions are required; this is not a managed-cloud platform backup. Encryption keys and provider configuration are managed separately.",
    },
    null,
    2,
  ),
  { mode: 0o600 },
);
await verifyBackup(destination);
console.log(
  "Database, media and deletion ledger saved. Keep this directory private and encrypted.",
);

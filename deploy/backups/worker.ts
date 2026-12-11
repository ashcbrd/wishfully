import type { R2Bucket } from "@cloudflare/workers-types";

export interface BackupEnvironment {
  BACKUPS: R2Bucket;
  MEDIA: R2Bucket;
  BACKUP_TOKEN: string;
  MONITOR_TOKEN: string;
}
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
};
const idPattern = /^\d{13}-[a-f0-9-]{36}$/;
const partPattern = /^part-\d{5}$/;
const digestPattern = /^[a-f0-9]{64}$/;
const maxPartSize = 20 * 1024 * 1024;
type Completion = {
  id: string;
  completedAt: string;
  parts: { name: string; bytes: number; sha256: string }[];
};
function reply(status: number) {
  return new Response(null, { status, headers });
}
async function authorized(request: Request, secret: string) {
  if (!/^[a-f0-9]{64}$/.test(secret ?? "")) return false;
  const value = request.headers.get("authorization");
  if (value?.length !== 71) return false;
  const encoder = new TextEncoder();
  const hashes = await Promise.all(
    [value, "Bearer " + secret].map((token) =>
      crypto.subtle.digest("SHA-256", encoder.encode(token)),
    ),
  );
  const a = new Uint8Array(hashes[0]);
  const b = new Uint8Array(hashes[1]);
  let different = 0;
  for (let i = 0; i < a.length; i++) different |= a[i] ^ b[i];
  return different === 0;
}
function validCompletion(value: unknown, id: string): value is Completion {
  if (!value || typeof value !== "object") return false;
  const record = value as Completion;
  return (
    record.id === id &&
    idPattern.test(id) &&
    Array.isArray(record.parts) &&
    record.parts.length > 0 &&
    record.parts.length <= 40 &&
    record.parts.every(
      (part, index) =>
        part.name === `part-${String(index).padStart(5, "0")}` &&
        Number.isSafeInteger(part.bytes) &&
        part.bytes > 0 &&
        part.bytes <= maxPartSize &&
        digestPattern.test(part.sha256),
    )
  );
}

const worker = {
  async fetch(request: Request, env: BackupEnvironment): Promise<Response> {
    try {
      const url = new URL(request.url);
      if (url.search || env.BACKUP_TOKEN === env.MONITOR_TOKEN)
        return reply(404);
      if (url.pathname === "/health" && request.method === "GET") {
        if (!(await authorized(request, env.MONITOR_TOKEN))) return reply(404);
        return await checkBackupHealth(env);
      }
      if (!(await authorized(request, env.BACKUP_TOKEN))) return reply(404);
      if (url.pathname.startsWith("/media/") && request.method === "GET") {
        return await readSourceMedia(env, url);
      }
      return await handleSnapshot(request, env, url);
    } catch {
      return reply(503);
    }
  },
};

export default worker;

async function checkBackupHealth(env: BackupEnvironment) {
  const latest = await env.BACKUPS.get("latest.json");
  const data = latest ? await latest.json<Completion>() : null;
  const age = Date.now() - Date.parse(data?.completedAt ?? "");
  let healthy = Number.isFinite(age) && age >= 0 && age < 32 * 3600_000;
  await env.MEDIA.list({ limit: 1 });
  if (!data || !validCompletion(data, data.id)) healthy = false;
  if (healthy && data) {
    if (!(await env.BACKUPS.head(`snapshots/${data.id}/manifest.json`)))
      healthy = false;
    for (const part of data.parts) {
      const stored = await env.BACKUPS.head(
        `snapshots/${data.id}/${part.name}`,
      );
      if (
        stored?.size !== part.bytes ||
        stored.customMetadata?.sha256 !== part.sha256
      )
        healthy = false;
    }
  }
  return Response.json(
    { healthy, lastSuccessfulBackup: data?.completedAt ?? null },
    { status: healthy ? 200 : 503, headers },
  );
}

async function readSourceMedia(env: BackupEnvironment, url: URL) {
  const key = url.pathname.slice(7);
  if (
    !/^(free-wishlist-media|event-media)\/[a-f0-9-]{36}\/[a-f0-9-]{36}\.webp$/.test(
      key,
    )
  )
    return reply(404);
  const object = await env.MEDIA.get(key);
  return object
    ? new Response(object.body as unknown as ReadableStream, {
        headers,
      })
    : reply(404);
}

async function completeSnapshot(
  request: Request,
  env: BackupEnvironment,
  id: string,
  key: string,
) {
  const record: unknown = await request.json();
  if (!validCompletion(record, id)) return reply(400);
  for (const part of record.parts) {
    const object = await env.BACKUPS.head(`snapshots/${id}/${part.name}`);
    if (
      object?.size !== part.bytes ||
      object.customMetadata?.sha256 !== part.sha256
    )
      return reply(409);
  }
  const completed = {
    ...record,
    completedAt: new Date().toISOString(),
  };
  const saved = await env.BACKUPS.put(key, JSON.stringify(completed), {
    onlyIf: { etagDoesNotMatch: "*" },
    httpMetadata: { contentType: "application/json" },
  });
  if (!saved) return reply(409);
  await env.BACKUPS.put("latest.json", JSON.stringify(completed));
  return reply(201);
}

async function storeChunk(
  request: Request,
  env: BackupEnvironment,
  key: string,
  size: number,
) {
  const sha256 = request.headers.get("x-backup-sha256") ?? "";
  if (!digestPattern.test(sha256)) return reply(400);
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength !== size) return reply(400);
  const saved = await env.BACKUPS.put(key, bytes, {
    onlyIf: { etagDoesNotMatch: "*" },
    sha256,
    customMetadata: { sha256 },
    httpMetadata: { contentType: "application/octet-stream" },
  });
  return reply(saved ? 201 : 409);
}

async function handleSnapshot(
  request: Request,
  env: BackupEnvironment,
  url: URL,
) {
  const [, root, id, name, extra] = url.pathname.split("/");
  if (root !== "snapshots" || !idPattern.test(id ?? "") || extra)
    return reply(404);
  if (!partPattern.test(name ?? "") && name !== "manifest.json")
    return reply(404);
  const key = `snapshots/${id}/${name}`;
  if (request.method === "GET") {
    const object = await env.BACKUPS.get(key);
    return object
      ? new Response(object.body as unknown as ReadableStream, { headers })
      : reply(404);
  }
  if (request.method !== "PUT") return reply(405);
  const size = Number(request.headers.get("content-length"));
  if (
    !Number.isSafeInteger(size) ||
    size < 1 ||
    size > (name === "manifest.json" ? 200_000 : maxPartSize)
  )
    return reply(413);
  if (name === "manifest.json") {
    return await completeSnapshot(request, env, id, key);
  }
  return await storeChunk(request, env, key, size);
}

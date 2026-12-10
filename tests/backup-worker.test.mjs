import { test } from "node:test";
import assert from "node:assert/strict";
import { getPlatformProxy } from "wrangler";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import worker from "../deploy/backups/worker.ts";

test("private R2 backups enforce scopes, immutable chunks, integrity and freshness", async () => {
  const platform = await getPlatformProxy({
    configPath: "deploy/backups/wrangler.jsonc",
    persist: false,
    remoteBindings: false,
    envFiles: [],
  });
  const env = {
    ...platform.env,
    BACKUP_TOKEN: randomBytes(32).toString("hex"),
    MONITOR_TOKEN: randomBytes(32).toString("hex"),
  };
  const id = Date.now() + "-" + randomUUID();
  const data = new TextEncoder().encode("synthetic encrypted archive fixture");
  const hash = createHash("sha256").update(data).digest("hex");
  const path = `/snapshots/${id}/part-00000`;
  function request(path, token, method = "GET", body, extra = {}) {
    const bytes =
      body === undefined
        ? undefined
        : typeof body === "string"
          ? new TextEncoder().encode(body)
          : body;
    return worker.fetch(
      new Request("https://backup.example" + path, {
        method,
        body: bytes,
        headers: {
          ...(token ? { Authorization: "Bearer " + token } : {}),
          ...(bytes ? { "Content-Length": String(bytes.byteLength) } : {}),
          ...extra,
        },
      }),
      env,
    );
  }
  try {
    assert.equal((await request("/health", env.MONITOR_TOKEN)).status, 503);
    assert.equal((await request(path)).status, 404);
    assert.equal(
      (await request(path, env.MONITOR_TOKEN, "PUT", data)).status,
      404,
    );
    assert.equal(
      (
        await request(path, env.BACKUP_TOKEN, "PUT", data, {
          "X-Backup-Sha256": "0".repeat(64),
        })
      ).status,
      503,
    );
    assert.equal(await env.BACKUPS.head(path.slice(1)), null);
    assert.equal(
      (
        await request(path, env.BACKUP_TOKEN, "PUT", data, {
          "X-Backup-Sha256": hash,
        })
      ).status,
      201,
    );
    assert.equal(
      (
        await request(path, env.BACKUP_TOKEN, "PUT", data, {
          "X-Backup-Sha256": hash,
        })
      ).status,
      409,
    );
    assert.deepEqual(
      new Uint8Array(
        await (await request(path, env.BACKUP_TOKEN)).arrayBuffer(),
      ),
      data,
    );
    const manifest = {
      id,
      parts: [{ name: "part-00000", bytes: data.length, sha256: hash }],
    };
    assert.equal(
      (
        await request(
          `/snapshots/${id}/manifest.json`,
          env.BACKUP_TOKEN,
          "PUT",
          JSON.stringify({
            ...manifest,
            parts: [{ ...manifest.parts[0], bytes: 999 }],
          }),
        )
      ).status,
      409,
    );
    assert.equal((await request("/health", env.MONITOR_TOKEN)).status, 503);
    assert.equal(
      (
        await request(
          `/snapshots/${id}/manifest.json`,
          env.BACKUP_TOKEN,
          "PUT",
          JSON.stringify(manifest),
        )
      ).status,
      201,
    );
    assert.equal((await request("/health", env.MONITOR_TOKEN)).status, 200);
    assert.equal((await request(path, env.BACKUP_TOKEN, "DELETE")).status, 405);
    assert.equal(
      (await request("/media/free-wishlist-media/unsafe", env.BACKUP_TOKEN))
        .status,
      404,
    );
    const mediaPath = `free-wishlist-media/${randomUUID()}/${randomUUID()}.webp`;
    await env.MEDIA.put(mediaPath, data);
    assert.equal(
      (await request("/media/" + mediaPath, env.BACKUP_TOKEN)).status,
      200,
    );
    assert.equal(
      (await request("/media/" + mediaPath, env.MONITOR_TOKEN)).status,
      404,
    );
    assert.equal(
      (await request("/media/" + mediaPath, env.BACKUP_TOKEN, "DELETE")).status,
      404,
    );
    await env.BACKUPS.delete(path.slice(1));
    assert.equal((await request("/health", env.MONITOR_TOKEN)).status, 503);
    await env.BACKUPS.put(path.slice(1), data, {
      customMetadata: { sha256: hash },
    });
    assert.equal((await request("/health", env.MONITOR_TOKEN)).status, 200);
    await env.BACKUPS.put(
      "latest.json",
      JSON.stringify({
        ...manifest,
        completedAt: new Date(Date.now() - 33 * 3600_000).toISOString(),
      }),
    );
    assert.equal((await request("/health", env.MONITOR_TOKEN)).status, 503);
  } finally {
    await platform.dispose();
  }
});

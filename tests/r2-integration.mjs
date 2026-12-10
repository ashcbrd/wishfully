// Real workerd/R2 binding checks. Only loopback servers and disposable local
// objects are used; Cloudflare credentials and a Supabase project are unnecessary.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { setTimeout } from "node:timers/promises";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { createMediaStorage } from "../src/server/media-store.ts";

const root = await mkdtemp(join(tmpdir(), "wishfully-r2-"));
const id = randomUUID();
const path = randomUUID() + "/" + id + ".webp";
const token = randomBytes(32).toString("hex");
const authorizationSecret = randomBytes(32).toString("hex");
let published = false,
  callbackCount = 0,
  child;
const callback = createServer(async (request, response) => {
  callbackCount++;
  assert.equal(request.headers.authorization, "Bearer " + authorizationSecret);
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  assert.equal(JSON.parse(Buffer.concat(chunks)).id, id);
  response.writeHead(published ? 200 : 404, {
    "content-type": "application/json",
  });
  response.end(published ? JSON.stringify({ path }) : "");
});
let output = "";
try {
  callback.listen(0, "127.0.0.1");
  await once(callback, "listening");
  const callbackOrigin = "http://127.0.0.1:" + callback.address().port;
  const probe = createServer();
  probe.listen(0, "127.0.0.1");
  await once(probe, "listening");
  const port = probe.address().port;
  await new Promise((resolve) => probe.close(resolve));
  const config = join(root, "wrangler.json");
  await writeFile(
    config,
    JSON.stringify({
      name: "wishfully-media-local-test",
      main: resolve("deploy/media/worker.ts"),
      compatibility_date: "2026-12-01",
      vars: {
        MEDIA_TOKEN: token,
        AUTHORIZATION_SECRET: authorizationSecret,
        APP_ORIGIN: callbackOrigin,
        LOCAL_TESTING: "true",
      },
      r2_buckets: [{ binding: "MEDIA", bucket_name: "disposable-media" }],
    }),
    { mode: 0o600 },
  );
  child = spawn(
    process.execPath,
    [
      "node_modules/wrangler/bin/wrangler.js",
      "dev",
      "--config",
      config,
      "--local",
      "--port",
      String(port),
      "--persist-to",
      join(root, "state"),
    ],
    {
      stdio: ["ignore", "pipe", "pipe"],
      env: {
        ...process.env,
        WRANGLER_SEND_METRICS: "false",
        WRANGLER_HIDE_BANNER: "true",
      },
    },
  );
  child.stdout.on("data", (chunk) => {
    output += chunk;
  });
  child.stderr.on("data", (chunk) => {
    output += chunk;
  });
  const origin = "http://127.0.0.1:" + port;
  let ready = false;
  for (let n = 0; n < 150; n++) {
    try {
      await fetch(origin);
      ready = true;
      break;
    } catch {
      /* Starting workerd. */
    }
    if (child.exitCode !== null) break;
    await setTimeout(100);
  }
  assert(ready, "Local R2 Worker did not start: " + output);
  const env = {
    MEDIA_STORAGE_PROVIDER: "r2",
    R2_MEDIA_ORIGIN: origin,
    R2_MEDIA_TOKEN: token,
    R2_AUTHORIZATION_SECRET: authorizationSecret,
    TEST_DATABASE_IS_DISPOSABLE: "1",
    NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
  };
  const store = createMediaStorage(
    createClient(env.NEXT_PUBLIC_SUPABASE_URL, "unused-local-key"),
    env,
  );
  const photo = await sharp({
    create: { width: 32, height: 32, channels: 3, background: "#ed95b5" },
  })
    .webp({ lossless: true })
    .toBuffer();
  const bucket = store.from("free-wishlist-media");
  const options = { contentType: "image/webp", upsert: false };
  assert.equal((await bucket.upload(path, photo, options)).error, null);
  assert.equal(
    (await bucket.upload(path, photo, options)).error.statusCode,
    "409",
  );
  assert.equal(
    (await fetch(origin + "/objects/free-wishlist-media/" + path)).status,
    404,
  );
  assert.equal((await fetch(origin + "/wishlists/" + id)).status, 404);
  published = true;
  const visible = await fetch(origin + "/wishlists/" + id);
  assert.equal(visible.status, 200);
  assert.equal(visible.headers.get("cache-control"), "private, no-store");
  assert.equal(
    visible.headers.get("access-control-allow-origin"),
    callbackOrigin,
  );
  assert.deepEqual(Buffer.from(await visible.arrayBuffer()), photo);
  published = false;
  assert.equal((await fetch(origin + "/wishlists/" + id)).status, 404);
  assert.equal(callbackCount, 3);
  // Backup/delete/restore preserves the exact lossless bytes in either namespace.
  for (const name of ["free-wishlist-media", "event-media"]) {
    const media = store.from(name);
    if (name === "event-media")
      assert.equal((await media.upload(path, photo, options)).error, null);
    const archived = await media.download(path);
    assert.equal(archived.error, null);
    assert.equal((await media.remove([path])).error, null);
    assert.equal((await media.download(path)).error.statusCode, "404");
    const bytes = new Uint8Array(await archived.data.arrayBuffer());
    assert.equal((await media.upload(path, bytes, options)).error, null);
    assert.deepEqual(
      Buffer.from(await (await media.download(path)).data.arrayBuffer()),
      photo,
    );
    assert.equal((await media.remove([path])).error, null);
    assert.equal((await media.remove([path])).error, null);
  }
  published = true;
  assert.equal((await fetch(origin + "/wishlists/" + id)).status, 404);
  console.log(
    "PASS: local R2 writes, conflict protection, private access, per-view authorization, exact-byte recovery and idempotent deletion",
  );
} finally {
  callback.close();
  callback.closeAllConnections();
  if (child && child.exitCode === null) {
    const ended = once(child, "exit");
    child.kill("SIGTERM");
    await ended;
  }
  await rm(root, { recursive: true, force: true });
}

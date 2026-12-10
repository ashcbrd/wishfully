import assert from "node:assert/strict";
import { createMediaStorage } from "../src/server/media-store.ts";
import { execFileSync } from "node:child_process";
import { randomUUID, randomBytes, createHash } from "node:crypto";
import { mkdtemp, writeFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { verifyBackup } from "../scripts/backup-files.mjs";

const db = new URL(process.env.TEST_DATABASE_URL ?? "http://invalid");
const backend = new URL(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://invalid",
);
if (
  process.env.TEST_DATABASE_IS_DISPOSABLE !== "1" ||
  db.hostname !== "127.0.0.1" ||
  db.port !== "54322" ||
  db.pathname !== "/postgres" ||
  backend.origin !== "http://127.0.0.1:54321"
)
  throw new Error(
    "This recovery drill requires the disposable default local Supabase project",
  );
const root = await mkdtemp(join(tmpdir(), "wishlist-recovery-"));
const snapshot = join(root, "snapshot");
const restoredDB = "wishlist_restore_" + randomUUID().replaceAll("-", "");
const pgEnv = {
  ...process.env,
  PGHOST: db.hostname,
  PGPORT: db.port,
  PGUSER: "supabase_admin",
  PGPASSWORD: decodeURIComponent(db.password),
  PGDATABASE: "postgres",
};
const service = createClient(
  backend.origin,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: { persistSession: false, autoRefreshToken: false },
  },
);
const users = [],
  events = [],
  objects = [],
  wishlists = [],
  wishlistObjects = [];
let databaseCreated = false;
const run = (command, args, env = process.env) =>
  execFileSync(command, args, {
    env,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
const script = (file, argument, extra) =>
  run(process.execPath, [file, argument], { ...process.env, ...extra });
async function checked(request) {
  const result = await request;
  if (result.error) throw result.error;
  return result.data;
}
try {
  for (let i = 0; i < 2; i++) {
    const result = await checked(
      service.auth.admin.createUser({
        email: randomUUID() + "@example.test",
        password: randomUUID() + "A!",
        email_confirm: true,
      }),
    );
    users.push(result.user.id);
  }
  const pixels = await sharp({
    create: { width: 2, height: 2, channels: 3, background: "#123456" },
  })
    .webp()
    .toBuffer();
  for (let i = 0; i < 3; i++) {
    const event = await checked(
      service
        .from("events")
        .insert({
          owner_id: users[i === 2 ? 1 : 0],
          slug: randomUUID().replaceAll("-", ""),
          title: "Disposable recovery fixture",
          starts_at: new Date().toISOString(),
          location: "Fixture",
          minimum: 0,
          maximum: 10000,
        })
        .select("id,slug")
        .single(),
    );
    events.push(event);
    const path = event.id + "/" + randomUUID() + ".webp";
    objects.push(path);
    await checked(
      service.from("media").insert({ event_id: event.id, path, ready: true }),
    );
    await checked(
      createMediaStorage(service, process.env)
        .from("event-media")
        .upload(path, pixels, { contentType: "image/webp", upsert: false }),
    );
  }
  for (let i = 0; i < 2; i++) {
    const credential = randomBytes(32).toString("hex");
    const slug = randomBytes(18).toString("hex");
    const id = await checked(
      service.rpc("create_free_wishlist", {
        public_slug: slug,
        credential,
        list_title: "Disposable wishlist recovery fixture",
        list_message: "",
      }),
    );
    wishlists.push({ id, slug });
    const gift = randomUUID();
    await checked(
      service.rpc("write_free_wishlist_item", {
        credential,
        expected_revision: 1,
        gift,
        patch: {
          name: "Gift",
          price: 100,
          quantity: 1,
          variant: "",
          url: "",
          description: "",
          notes: "",
        },
        remove_item: false,
      }),
    );
    const path = id + "/" + randomUUID() + ".webp";
    wishlistObjects.push(path);
    const media_id = await checked(
      service.rpc("reserve_free_wishlist_image", {
        credential,
        expected_revision: 2,
        gift,
        media_path: path,
      }),
    );
    await checked(
      createMediaStorage(service, process.env)
        .from("free-wishlist-media")
        .upload(path, pixels, { contentType: "image/webp", upsert: false }),
    );
    await checked(
      service.rpc("finish_free_wishlist_image", {
        credential,
        expected_revision: 2,
        gift,
        media_id,
      }),
    );
  }
  script("scripts/backup.mjs", snapshot, {
    BACKUP_READ_ONLY_WINDOW: "confirmed",
    BACKUP_DATABASE_URL: db.href,
  });
  const manifest = await verifyBackup(snapshot);
  assert(manifest.files.some((f) => f.path === "media/" + objects[0]));
  assert(
    manifest.files.some((f) => f.path === "free-media/" + wishlistObjects[0]),
  );
  if (process.platform !== "win32") {
    assert.equal((await stat(snapshot)).mode & 0o777, 0o700);
    assert.equal(
      (await stat(join(snapshot, "database.dump"))).mode & 0o777,
      0o600,
    );
  }
  run("createdb", [restoredDB], pgEnv);
  databaseCreated = true;
  run(
    "psql",
    [
      "-XqAt",
      "-v",
      "ON_ERROR_STOP=1",
      "-d",
      restoredDB,
      "-c",
      "drop schema public;",
    ],
    pgEnv,
  );
  run(
    "pg_restore",
    [
      "--no-owner",
      "--exit-on-error",
      "--dbname",
      restoredDB,
      join(snapshot, "database.dump"),
    ],
    pgEnv,
  );
  const count = run(
    "psql",
    [
      "-XqAt",
      "-v",
      "ON_ERROR_STOP=1",
      "-d",
      restoredDB,
      "-c",
      `select count(*) from public.events where id in (${events.map((e) => "'" + e.id + "'").join(",")});`,
    ],
    pgEnv,
  );
  assert.equal(count.trim(), "3");
  // Re-run application permission/transaction checks against the restored database.
  run("python3", ["tests/database.py"], {
    ...process.env,
    TEST_DATABASE_URL: `postgresql://postgres:${encodeURIComponent(db.password)}@127.0.0.1:54322/${restoredDB}`,
  });
  console.log(
    "PASS: database archive restored into an isolated database; application DB regression suite passed after restore",
  );

  const newestLedger = join(root, "newest-ledger.json");
  await writeFile(
    newestLedger,
    JSON.stringify({
      events: [{ slug: events[1].slug, deleted_at: new Date().toISOString() }],
      accounts: [{ user_id: users[1], deleted_at: new Date().toISOString() }],
      wishlists: [
        { slug: wishlists[1].slug, deleted_at: new Date().toISOString() },
      ],
    }),
    { mode: 0o600 },
  );
  const restoreEnv = { RESTORE_READ_ONLY_WINDOW: "confirmed" };
  script("scripts/replay-deletions.mjs", newestLedger, restoreEnv);
  script("scripts/replay-deletions.mjs", newestLedger, restoreEnv);
  const remaining = await checked(
    service
      .from("events")
      .select("id")
      .in(
        "id",
        events.map((e) => e.id),
      ),
  );
  assert.deepEqual(
    remaining.map((e) => e.id),
    [events[0].id],
  );
  const account = await service.auth.admin.getUserById(users[1]);
  assert(account.error && account.error.status === 404);
  const retainedWishlists = await checked(
    service
      .from("free_wishlists")
      .select("id")
      .in(
        "id",
        wishlists.map((list) => list.id),
      ),
  );
  assert.deepEqual(
    retainedWishlists.map((list) => list.id),
    [wishlists[0].id],
  );
  await checked(
    createMediaStorage(service, process.env)
      .from("event-media")
      .remove(objects),
  );
  await checked(
    createMediaStorage(service, process.env)
      .from("free-wishlist-media")
      .remove(wishlistObjects),
  );
  const result = JSON.parse(
    script("scripts/restore-media.mjs", snapshot, restoreEnv),
  );
  assert.equal(result.restored, 2);
  assert(result.skipped >= 3);
  const recovered = await checked(
    createMediaStorage(service, process.env)
      .from("event-media")
      .download(objects[0]),
  );
  assert.equal(
    createHash("sha256")
      .update(Buffer.from(await recovered.arrayBuffer()))
      .digest("hex"),
    createHash("sha256").update(pixels).digest("hex"),
  );
  const recoveredWishlist = await checked(
    createMediaStorage(service, process.env)
      .from("free-wishlist-media")
      .download(wishlistObjects[0]),
  );
  assert.deepEqual(Buffer.from(await recoveredWishlist.arrayBuffer()), pixels);
  assert(
    (
      await createMediaStorage(service, process.env)
        .from("free-wishlist-media")
        .download(wishlistObjects[1])
    ).error,
  );
  const repeated = JSON.parse(
    script("scripts/restore-media.mjs", snapshot, restoreEnv),
  );
  assert.equal(repeated.restored, 0);
  const different = await sharp({
    create: { width: 2, height: 2, channels: 3, background: "#ffffff" },
  })
    .webp()
    .toBuffer();
  await checked(
    createMediaStorage(service, process.env)
      .from("event-media")
      .remove([objects[0]]),
  );
  await checked(
    createMediaStorage(service, process.env)
      .from("event-media")
      .upload(objects[0], different, {
        contentType: "image/webp",
        upsert: false,
      }),
  );
  assert.throws(
    () => script("scripts/restore-media.mjs", snapshot, restoreEnv),
    /refusing to overwrite/,
  );
  console.log(
    "PASS: deletion replay is idempotent; deleted event/account/wishlist media stays excluded; retained media in both buckets restores exactly; mismatched destination objects are not overwritten",
  );
} finally {
  if (databaseCreated) run("dropdb", [restoredDB], pgEnv);
  if (objects.length)
    await checked(
      createMediaStorage(service, process.env)
        .from("event-media")
        .remove(objects),
    );
  if (wishlistObjects.length)
    await checked(
      createMediaStorage(service, process.env)
        .from("free-wishlist-media")
        .remove(wishlistObjects),
    );
  for (const wishlist of wishlists) {
    await checked(
      service.from("free_wishlists").delete().eq("id", wishlist.id),
    );
    await checked(
      service
        .from("free_wishlist_tombstones")
        .delete()
        .eq("slug", wishlist.slug),
    );
  }
  if (wishlistObjects.length)
    await checked(
      service.from("free_wishlist_images").delete().in("path", wishlistObjects),
    );
  for (const event of events) {
    await checked(service.from("events").delete().eq("id", event.id));
    await checked(service.from("tombstones").delete().eq("slug", event.slug));
  }
  if (objects.length)
    await checked(service.from("media").delete().in("path", objects));
  for (const user of users) {
    const { error } = await service.auth.admin.deleteUser(user);
    if (error && error.status !== 404) throw error;
    await checked(
      service.from("account_tombstones").delete().eq("user_id", user),
    );
  }
  await rm(root, { recursive: true, force: true });
}

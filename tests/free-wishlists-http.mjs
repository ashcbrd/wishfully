import assert from "node:assert/strict";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import sharp from "sharp";
export async function verifyFreeWishlistHttp(admin, base) {
  const credential = randomBytes(32).toString("hex");
  const hash = createHash("sha256").update(credential).digest("hex");
  const slug = randomBytes(18).toString("hex");
  const gift = randomUUID();
  let wid, path;
  const rpc = async (name, args) => {
    const result = await admin.rpc(name, args);
    if (result.error) throw result.error;
    return result.data;
  };
  try {
    wid = await rpc("create_free_wishlist", {
      public_slug: slug,
      credential: hash,
      list_title: "Christmas gift ideas",
      list_message: "A few ideas for friends and family.",
    });
    await rpc("write_free_wishlist_item", {
      credential: hash,
      expected_revision: 1,
      gift,
      patch: {
        name: "Free wishlist headphones",
        price: 249000,
        quantity: 1,
        variant: "Cream",
        url: "https://example.test/product",
        description: "A gift idea",
        notes: "",
      },
      remove_item: false,
    });
    const page = await fetch(base + "/wishlists/" + slug);
    assert.equal(page.status, 200);
    const html = await page.text();
    assert(html.includes("Free wishlist headphones"));
    assert(
      new RegExp(
        `href="/wishlists/new\\?from=${slug}"[^>]*>Create your own wishlist</a>`,
      ).test(html),
    );
    assert(!html.includes(credential) && !html.includes(hash));
    assert(
      !html.includes("Reserve gift") &&
        !html.includes("Save RSVP") &&
        !html.includes("Mark as purchased"),
    );
    assert(!html.includes("<form"));
    assert(page.headers.get("cache-control").includes("no-store"));
    assert.equal(page.headers.get("referrer-policy"), "no-referrer");
    const editor = await fetch(base + "/wishlists/edit/" + credential);
    assert((await editor.text()).includes("Copy private editing link"));
    const stranger = await fetch(base + "/wishlists/edit/" + "0".repeat(64));
    assert(!(await stranger.text()).includes("Free wishlist headphones"));
    const qr = await fetch(base + "/api/wishlist-qr/" + slug + "?download=1");
    assert.equal(qr.status, 200);
    assert.equal(qr.headers.get("content-type"), "image/png");
    assert(qr.headers.get("content-disposition").startsWith("attachment"));
    assert((await qr.arrayBuffer()).byteLength > 100);
    path = wid + "/" + randomUUID() + ".webp";
    const mid = await rpc("reserve_free_wishlist_image", {
      credential: hash,
      expected_revision: 2,
      gift,
      media_path: path,
    });
    assert.equal(
      (await fetch(base + "/api/wishlist-image/" + mid)).status,
      404,
    );
    const bytes = await sharp({
      create: { width: 20, height: 20, channels: 3, background: "#702d44" },
    })
      .webp()
      .toBuffer();
    const { error: uploadError } = await admin.storage
      .from("free-wishlist-media")
      .upload(path, bytes, { contentType: "image/webp" });
    if (uploadError) throw uploadError;
    await rpc("finish_free_wishlist_image", {
      credential: hash,
      expected_revision: 2,
      gift,
      media_id: mid,
    });
    const photo = await fetch(base + "/api/wishlist-image/" + mid);
    assert.equal(photo.status, 200);
    assert.equal(photo.headers.get("content-type"), "image/webp");
    assert.deepEqual(Buffer.from(await photo.arrayBuffer()), bytes);
    const { error: expiryError } = await admin
      .from("free_wishlists")
      .update({ expires_at: new Date(Date.now() - 1000).toISOString() })
      .eq("id", wid);
    if (expiryError) throw expiryError;
    assert(
      !(await (await fetch(base + "/wishlists/" + slug)).text()).includes(
        "Free wishlist headphones",
      ),
    );
    assert.equal(
      (await fetch(base + "/api/wishlist-image/" + mid)).status,
      404,
    );
    assert.equal((await fetch(base + "/api/wishlist-qr/" + slug)).status, 404);
    const maintenance = await fetch(base + "/api/jobs", {
      method: "POST",
      headers: { Authorization: "Bearer " + process.env.CRON_SECRET },
    });
    assert.equal(maintenance.status, 200);
    assert((await maintenance.json()).freeWishlistsDeleted >= 1);
    const { data: remaining } = await admin
      .from("free_wishlists")
      .select("id")
      .eq("id", wid);
    assert.equal(remaining.length, 0);
    assert(
      (await admin.storage.from("free-wishlist-media").download(path)).error,
    );
    console.log(
      "PASS: account-free public/editor isolation, no guest mutation forms, QR, photo visibility, request-time expiry and scheduled photo cleanup",
    );
  } finally {
    if (wid) await admin.from("free_wishlists").delete().eq("id", wid);
    if (path) {
      await admin.storage.from("free-wishlist-media").remove([path]);
      await admin.from("free_wishlist_images").delete().eq("path", path);
    }
    await admin.from("free_wishlist_tombstones").delete().eq("slug", slug);
  }
}

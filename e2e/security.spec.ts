import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import sharp from "sharp";

test("public content stays escaped, forged origins fail, and revoked media cannot enter the optimizer", async ({
  page,
  request,
  baseURL,
}) => {
  if (
    process.env.TEST_DATABASE_IS_DISPOSABLE !== "1" ||
    process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:54321"
  )
    throw new Error("Disposable default local backend required");
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
  const token = randomBytes(32).toString("hex");
  const credential = createHash("sha256").update(token).digest("hex");
  const slug = randomBytes(18).toString("hex");
  const gift = randomUUID();
  const payload = '<img src=x onerror="window.__wishlistXss=1">';
  const ip = randomBytes(2);
  await page
    .context()
    .setExtraHTTPHeaders({ "x-forwarded-for": `198.19.${ip[0]}.${ip[1]}` });
  const rpc = async (name: string, args: Record<string, unknown>) => {
    const result = await admin.rpc(name, args);
    if (result.error) throw result.error;
    return result.data;
  };
  let id: string | undefined,
    path: string | undefined,
    media: string | undefined;
  try {
    id = await rpc("create_free_wishlist", {
      public_slug: slug,
      credential,
      list_title: payload,
      list_message: payload,
    });
    await rpc("write_free_wishlist_item", {
      credential,
      expected_revision: 1,
      gift,
      patch: {
        name: payload,
        price: 100,
        quantity: 1,
        variant: "",
        url: "https://example.test/product",
        description: payload,
        notes: "",
      },
    });
    path = `${id}/${randomUUID()}.webp`;
    media = await rpc("reserve_free_wishlist_image", {
      credential,
      expected_revision: 2,
      gift,
      media_path: path,
    });
    const bytes = await sharp({
      create: { width: 20, height: 20, channels: 3, background: "#702d44" },
    })
      .webp()
      .toBuffer();
    const upload = await admin.storage
      .from("free-wishlist-media")
      .upload(path, bytes, { contentType: "image/webp" });
    if (upload.error) throw upload.error;
    await rpc("finish_free_wishlist_image", {
      credential,
      expected_revision: 2,
      gift,
      media_id: media,
    });
    const shared = `/wishlists/${slug}`;
    const response = await page.goto(shared);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(payload);
    expect(await page.locator("img[onerror]").count()).toBe(0);
    expect(await page.evaluate(() => "__wishlistXss" in window)).toBe(false);
    const html = await response!.text();
    expect(html).not.toContain(token);
    expect(html).not.toContain(credential);
    expect(html).not.toContain("management_hash");
    expect(response!.headers()["cache-control"]).toContain("no-store");
    expect(response!.headers()["referrer-policy"]).toBe("no-referrer");
    expect(response!.headers()["x-content-type-options"]).toBe("nosniff");
    const csp = response!.headers()["content-security-policy"];
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("'nonce-");
    if (process.env.PLAYWRIGHT_PRODUCTION === "1")
      expect(csp).not.toContain("'unsafe-eval'");
    const next = await request.get(shared);
    expect(next.headers()["content-security-policy"]).not.toBe(csp);
    for (const endpoint of ["/api/account/export", "/api/health"])
      expect((await request.get(endpoint)).status()).toBe(401);
    expect(
      (
        await request.post("/api/jobs", {
          headers: { authorization: "Bearer invalid" },
        })
      ).status(),
    ).toBe(401);

    const optimized = (source: string) =>
      "/_next/image?" + new URLSearchParams({ url: source, w: "640", q: "75" });
    expect(
      (
        await request.get(optimized("/artwork/soft-edges-v2/gift.webp"))
      ).status(),
    ).toBe(200);
    for (const source of [
      `/api/wishlist-image/${media}`,
      `/api/wishlist-qr/${slug}`,
      "/api/account/export",
      "https://example.test/private.png",
    ])
      expect((await request.get(optimized(source))).status()).toBe(400);
    expect((await request.get(`/api/wishlist-image/${media}`)).status()).toBe(
      200,
    );

    // Capture a valid action without executing it, then change only its Origin.
    const edit = `/wishlists/edit/${token}`;
    await page.goto(edit);
    await page
      .getByRole("button", { name: "Edit name and message", exact: true })
      .click();
    await page
      .getByLabel("Wishlist name", { exact: true })
      .fill("Authorized change");
    await page.route("**/*", async (route) => {
      if (
        route.request().method() === "POST" &&
        route.request().headers()["next-action"]
      )
        await route.abort();
      else await route.continue();
    });
    const sent = page.waitForRequest(
      (r) => r.method() === "POST" && Boolean(r.headers()["next-action"]),
    );
    await page
      .getByRole("button", { name: "Save wishlist details", exact: true })
      .click();
    const action = await sent;
    const headers = {
      "content-type": action.headers()["content-type"],
      "next-action": action.headers()["next-action"],
    };
    const bad = await request.post(edit, {
      headers: { ...headers, origin: "https://attacker.example" },
      data: action.postDataBuffer()!,
    });
    expect(bad.status()).toBeGreaterThanOrEqual(400);
    expect((await rpc("read_free_wishlist", { public_slug: slug })).title).toBe(
      payload,
    );
    const good = await request.post(edit, {
      headers: { ...headers, origin: new URL(baseURL!).origin },
      data: action.postDataBuffer()!,
    });
    expect(good.status()).toBe(200);
    expect((await rpc("read_free_wishlist", { public_slug: slug })).title).toBe(
      "Authorized change",
    );
    await page.unroute("**/*");

    const blocked = await admin
      .from("free_wishlists")
      .update({ blocked_at: new Date().toISOString() })
      .eq("id", id);
    if (blocked.error) throw blocked.error;
    expect((await request.get(`/api/wishlist-image/${media}`)).status()).toBe(
      404,
    );
    expect((await request.get(`/api/wishlist-qr/${slug}`)).status()).toBe(404);
    expect(
      (await request.get(optimized(`/api/wishlist-image/${media}`))).status(),
    ).toBe(400);
  } finally {
    await page.unroute("**/*");
    if (id) await admin.from("free_wishlists").delete().eq("id", id);
    if (path) await admin.storage.from("free-wishlist-media").remove([path]);
    if (media)
      await admin.from("free_wishlist_images").delete().eq("id", media);
    await admin.from("free_wishlist_tombstones").delete().eq("slug", slug);
  }
});

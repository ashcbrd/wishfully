import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import sharp from "sharp";

test("a signed-out creator shares a read-only wishlist and retains private editing", async ({
  page,
}) => {
  if (
    process.env.TEST_DATABASE_IS_DISPOSABLE !== "1" ||
    process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:54321"
  )
    throw new Error("Disposable default local backend required");
  const service = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
  const title = "Free wishlist " + randomUUID();
  let id = "",
    slug = "";
  try {
    await page.goto("/wishlists/new");
    await page.getByLabel("Wishlist name", { exact: true }).fill(title);
    await page
      .getByRole("button", { name: "Create my free wishlist", exact: true })
      .click();
    await expect(
      page.getByRole("button", {
        name: "Copy private editing link",
        exact: true,
      }),
    ).toBeVisible();
    const editingURL = page.url();
    const publicPath = await page
      .getByRole("link", { name: "Open public wishlist", exact: true })
      .getAttribute("href");
    slug = publicPath!.split("/").pop()!;
    const { data, error } = await service
      .from("free_wishlists")
      .select("id")
      .eq("slug", slug)
      .single();
    if (error) throw error;
    id = data.id;
    const add = page.locator("form").filter({
      has: page.getByRole("button", { name: "Add gift idea", exact: true }),
    });
    await add.getByLabel("Name", { exact: true }).fill("A thoughtful gift");
    await add.getByLabel("Price (₱)", { exact: true }).fill("1299.50");
    await add
      .getByLabel("Product link", { exact: true })
      .fill("https://example.test/product");
    await add
      .getByRole("button", { name: "Add gift idea", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "A thoughtful gift", exact: true }),
    ).toBeVisible();
    await page.getByText("Add a gift photo", { exact: true }).click();
    const buffer = await sharp({
      create: { width: 40, height: 40, channels: 3, background: "#702d44" },
    })
      .png()
      .toBuffer();
    const chooserPending = page.waitForEvent("filechooser");
    await page
      .getByRole("button", {
        name: "Gift photo (JPEG, PNG or WebP, up to 5 MB)",
        exact: true,
      })
      .click();
    await (
      await chooserPending
    ).setFiles({ name: "gift.png", mimeType: "image/png", buffer });
    await page
      .getByRole("button", { name: "Save gift photo", exact: true })
      .click();
    await expect(
      page.getByText("Gift photo saved.", { exact: true }),
    ).toBeVisible();
    await page.goto("/wishlists/new");
    await expect(
      page.getByRole("link", {
        name: "Continue editing " + title,
        exact: true,
      }),
    ).toHaveAttribute("href", new URL(editingURL).pathname);
    await page.context().clearCookies();
    await page.goto(publicPath!);
    await expect(
      page.getByRole("heading", { name: "A thoughtful gift", exact: true }),
    ).toBeVisible();
    await expect(page.locator("form")).toHaveCount(0);
    await expect(
      page.getByRole("button", {
        name: "Copy private editing link",
        exact: true,
      }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("img", { name: "A thoughtful gift", exact: true }),
    ).toHaveJSProperty("complete", true);
    await expect(
      page.getByRole("img", { name: "A thoughtful gift", exact: true }),
    ).not.toHaveJSProperty("naturalWidth", 0);
    const qr = await page.request.get(
      "/api/wishlist-qr/" + slug + "?download=1",
    );
    expect(qr.status()).toBe(200);
    expect(qr.headers()["content-type"]).toBe("image/png");
    await page.goto(editingURL);
    await page.getByText("Delete this wishlist", { exact: true }).click();
    await page
      .getByLabel("Type DELETE to confirm", { exact: true })
      .fill("DELETE");
    await page
      .getByRole("button", { name: "Delete wishlist", exact: true })
      .click();
    await expect(
      page.getByRole("button", {
        name: "Copy private editing link",
        exact: true,
      }),
    ).toHaveCount(0);
    await page.goto(publicPath!);
    await expect(
      page.getByRole("heading", { name: "A thoughtful gift", exact: true }),
    ).toHaveCount(0);
    expect((await page.request.get("/api/wishlist-qr/" + slug)).status()).toBe(
      404,
    );
  } finally {
    // Clean only this scenario's records, including partial-creation failures.
    const { data: partial } = await service
      .from("free_wishlists")
      .select("id,slug")
      .eq("title", title);
    const lists = new Map((partial ?? []).map((list) => [list.id, list.slug]));
    if (id) lists.set(id, slug);
    for (const [listID, listSlug] of lists) {
      const { data: images } = await service
        .from("free_wishlist_images")
        .select("path")
        .like("path", listID + "/%");
      await service.from("free_wishlists").delete().eq("id", listID);
      if (images?.length) {
        const paths = images.map((image) => image.path);
        await service.storage.from("free-wishlist-media").remove(paths);
        await service.from("free_wishlist_images").delete().in("path", paths);
      }
      await service
        .from("free_wishlist_tombstones")
        .delete()
        .eq("slug", listSlug);
    }
  }
});

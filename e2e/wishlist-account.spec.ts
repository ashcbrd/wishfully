import { test, expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import sharp from "sharp";

test.skip(
  process.env.NEXT_PUBLIC_ENABLE_EVENTS === "true",
  "Wishlist launch account flow",
);

test("a creator upgrades 10 to 20, retains gifts and sharing, and recovers ownership on another browser", async ({
  page,
  browser,
  request,
}) => {
  test.setTimeout(120000);
  if (
    process.env.TEST_DATABASE_IS_DISPOSABLE !== "1" ||
    process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:54321"
  )
    throw new Error("Disposable default local backend required");
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
  const credential = randomBytes(32).toString("hex");
  const hash = createHash("sha256").update(credential).digest("hex");
  const slug = randomBytes(18).toString("hex");
  const title = "Account wishlist " + randomUUID();
  const email = "wishlist-owner-" + randomUUID() + "@example.test";
  const mailIDs: string[] = [],
    listIDs: string[] = [],
    slugs = [slug];
  const second = await browser.newContext();
  // A disposable, loopback-only test server may trust these synthetic client IPs.
  // Default and production servers ignore the header unless TRUST_PROXY is enabled.
  const address = randomBytes(2);
  const testHeaders = {
    "x-forwarded-for": `198.18.${address[0]}.${address[1]}`,
  };
  await page.context().setExtraHTTPHeaders(testHeaders);
  await second.setExtraHTTPHeaders(testHeaders);
  let mediaId = "";
  let objectPath = "";
  async function rpc(name: string, args: Record<string, unknown>) {
    const { data, error } = await admin.rpc(name, args);
    if (error) throw error;
    return data;
  }
  async function emailCode(target: Page) {
    await target.getByLabel("Email address", { exact: true }).fill(email);
    await target
      .getByRole("button", { name: "Email me a code", exact: true })
      .click();
    await expect(target).toHaveURL(/\/login\/code$/);
    let messageId = "";
    await expect
      .poll(async () => {
        const inbox = await (
          await request.get(
            "http://127.0.0.1:54324/api/v1/search?query=" +
              encodeURIComponent("to:" + email),
          )
        ).json();
        messageId =
          inbox.messages?.find(
            (message: { ID: string }) => !mailIDs.includes(message.ID),
          )?.ID ?? "";
        return Boolean(messageId);
      })
      .toBe(true);
    mailIDs.push(messageId);
    const message = await (
      await request.get("http://127.0.0.1:54324/api/v1/message/" + messageId)
    ).json();
    const code = String(message.Text).match(/\b\d{6}\b/)?.[0];
    expect(code).toBeTruthy();
    return code!;
  }
  async function submitCode(target: Page, code: string) {
    await target.getByLabel("Email code", { exact: true }).fill(code);
    await target
      .getByRole("button", { name: "Verify and continue", exact: true })
      .click();
  }
  async function addGift(name: string) {
    const form = page.locator("#add-gift form");
    await form.getByLabel("Gift name", { exact: true }).fill(name);
    await form.getByLabel("Price in pesos (₱)", { exact: true }).fill("500");
    await form
      .getByRole("button", { name: "Add gift idea", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
  }
  try {
    const id = await rpc("create_free_wishlist", {
      public_slug: slug,
      credential: hash,
      list_title: title,
      list_message: "",
    });
    listIDs.push(id);
    const seed = async (name: string) => {
      const gift = randomUUID();
      await rpc("write_free_wishlist_item", {
        credential: hash,
        expected_revision: null,
        gift,
        patch: {
          name,
          price: 50000,
          quantity: 1,
          variant: "",
          url: "",
          description: "",
          notes: "",
        },
      });
      return gift;
    };
    const gift = await seed("Original gift with photo");
    objectPath = id + "/" + randomUUID() + ".webp";
    mediaId = await rpc("reserve_free_wishlist_image", {
      credential: hash,
      expected_revision: 2,
      gift,
      media_path: objectPath,
    });
    const bytes = await sharp({
      create: { width: 24, height: 24, channels: 3, background: "#702d44" },
    })
      .webp()
      .toBuffer();
    const { error } = await admin.storage
      .from("free-wishlist-media")
      .upload(objectPath, bytes, { contentType: "image/webp" });
    if (error) throw error;
    await rpc("finish_free_wishlist_image", {
      credential: hash,
      expected_revision: 2,
      gift,
      media_id: mediaId,
    });
    for (let i = 2; i <= 9; i++) await seed("Existing gift " + i);
    const before = await rpc("read_owned_free_wishlist", { credential: hash });
    const qr = await (await request.get("/api/wishlist-qr/" + slug)).body();
    const privatePath = "/wishlists/edit/" + credential;
    const visitor = await second.newPage();
    await visitor.goto(privatePath);
    const staleGift = visitor.locator("article.free-gift-editor").first();
    await staleGift.getByText("Edit gift", { exact: true }).click();
    await staleGift
      .getByLabel("Gift name", { exact: true })
      .fill("Unauthorized stale change");
    await page.goto(privatePath);
    await expect(page.locator(".collection-heading")).toContainText("9 / 10");
    await page
      .locator("#add-gift")
      .getByRole("tab", { name: "A cash gift", exact: true })
      .click();
    await page
      .getByLabel("Cash gift name", { exact: true })
      .fill("A cash gift counts as one");
    await page
      .getByRole("button", { name: "Add gift idea", exact: true })
      .click();
    await expect(page.locator(".collection-heading")).toContainText("10 / 10");
    await expect(
      page.getByRole("button", { name: "Add gift idea", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Open public wishlist", exact: true }),
    ).toHaveAttribute("href", "/wishlists/" + slug);
    await page
      .getByRole("button", { name: "Save to a free account", exact: true })
      .click();
    await expect(page).toHaveURL(/\/login$/);
    await page
      .getByRole("button", {
        name: "Keep my wishlist without an account",
        exact: true,
      })
      .click();
    await expect(page.locator(".collection-heading")).toContainText("10 / 10");
    await page
      .getByRole("button", { name: "Save to a free account", exact: true })
      .click();
    const code = await emailCode(page);
    await submitCode(page, String((Number(code[0]) + 1) % 10) + code.slice(1));
    await expect(page.locator("main").getByRole("alert")).toContainText(
      "incorrect or expired",
    );
    await submitCode(page, code);
    await expect(page).toHaveURL(new RegExp("/wishlists/mine/" + id + "$"));
    await expect(page.locator(".collection-heading")).toContainText("10 / 20");
    const after = await rpc("read_owned_free_wishlist", { credential: hash });
    expect(after.expires_at).toBe(before.expires_at);
    expect(after.items.slice(0, 9)).toEqual(before.items);
    await staleGift
      .getByRole("button", { name: "Save gift changes", exact: true })
      .click();
    await expect(staleGift.getByRole("alert")).toContainText("unavailable");
    expect(
      (await rpc("read_owned_free_wishlist", { credential: hash })).items[0]
        .name,
    ).toBe("Original gift with photo");
    expect(
      await (await request.get("/api/wishlist-qr/" + slug)).body(),
    ).toEqual(qr);
    expect(
      await (await request.get("/api/wishlist-image/" + mediaId)).body(),
    ).toEqual(bytes);
    await page.goto(privatePath);
    await expect(page).toHaveURL(new RegExp("/wishlists/mine/" + id + "$"));
    await addGift("Gift eleven");
    for (let i = 12; i <= 19; i++) await seed("Account gift " + i);
    await page.reload();
    await addGift("Gift twenty");
    await expect(page.locator(".collection-heading")).toContainText("20 / 20");
    await expect(
      page.getByRole("button", { name: "Add gift idea", exact: true }),
    ).toHaveCount(0);
    const twentieth = page.locator("article.free-gift-editor").filter({
      has: page.getByRole("heading", { name: "Gift twenty", exact: true }),
    });
    await twentieth.getByText("Edit gift", { exact: true }).click();
    await twentieth
      .getByLabel("Gift name", { exact: true })
      .fill("Gift twenty edited");
    await twentieth
      .getByRole("button", { name: "Save gift changes", exact: true })
      .click();
    const updated = page.locator("article.free-gift-editor").filter({
      has: page.getByRole("heading", {
        name: "Gift twenty edited",
        exact: true,
      }),
    });
    await updated.getByText("Remove this gift", { exact: true }).click();
    await updated
      .getByRole("button", { name: "Remove gift", exact: true })
      .click();
    await expect(page.locator(".collection-heading")).toContainText("19 / 20");
    const exported = await (
      await page.request.get("/api/account/export")
    ).json();
    expect(exported.wishlists.map((w: { id: string }) => w.id)).toEqual([id]);
    expect(exported.wishlistItems).toHaveLength(19);
    expect(JSON.stringify(exported)).not.toContain(hash);
    await visitor.goto(privatePath);
    await expect(visitor).toHaveURL(/\/login$/);
    await visitor.goto("/wishlists/" + slug);
    await expect(
      visitor.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    await expect(
      visitor.getByRole("button", { name: /add gift|reserve|save gift/i }),
    ).toHaveCount(0);
    await page.goto("/wishlists/new");
    await page
      .getByLabel("Wishlist name", { exact: true })
      .fill("Account-created list");
    await page
      .getByRole("button", { name: "Create my free wishlist", exact: true })
      .click();
    await expect(page).toHaveURL(/\/wishlists\/mine\/[a-f0-9-]+$/);
    const extra = (
      await admin
        .from("free_wishlists")
        .select("id,slug,owner_id")
        .eq("id", page.url().split("/").pop()!)
        .single()
    ).data!;
    listIDs.push(extra.id);
    slugs.push(extra.slug);
    expect(extra.owner_id).toBe(exported.account.id);
    await expect(page.locator(".collection-heading")).toContainText("0 / 20");
    await page.goto("/wishlists/mine");
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(page).toHaveURL(/\/login$/);
    await visitor.goto("/login");
    await submitCode(visitor, await emailCode(visitor));
    await expect(visitor).toHaveURL(/\/wishlists\/mine$/);
    await visitor.getByRole("link", { name: title, exact: true }).click();
    await expect(visitor.locator(".collection-heading")).toContainText(
      "19 / 20",
    );
    expect(
      await visitor.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  } finally {
    await second.close();
    await admin.from("free_wishlists").delete().in("id", listIDs);
    if (objectPath)
      await admin.storage.from("free-wishlist-media").remove([objectPath]);
    if (mediaId)
      await admin.from("free_wishlist_images").delete().eq("id", mediaId);
    await admin.from("free_wishlist_tombstones").delete().in("slug", slugs);
    const { data } = await admin.auth.admin.listUsers();
    const user = data.users.find((user) => user.email === email);
    if (user) await admin.auth.admin.deleteUser(user.id);
    if (mailIDs.length)
      await request.delete("http://127.0.0.1:54324/api/v1/messages", {
        data: { IDs: mailIDs },
      });
  }
});

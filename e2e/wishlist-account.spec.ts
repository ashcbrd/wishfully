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
  const password = randomBytes(24).toString("hex");
  const listIDs: string[] = [],
    slugs = [slug];
  const second = await browser.newContext({
    baseURL: process.env.APP_ORIGIN || "http://127.0.0.1:3000",
  });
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
  async function passwordSignIn(target: Page, value = password) {
    const details = target.locator("details").filter({
      has: target.getByText("Sign in with an existing password", {
        exact: true,
      }),
    });
    if (!(await details.evaluate((node) => (node as HTMLDetailsElement).open)))
      await details.locator("summary").click();
    await details.getByLabel("Email", { exact: true }).fill(email);
    await details.getByLabel("Password", { exact: true }).fill(value);
    await details.getByRole("button", { name: "Sign in", exact: true }).click();
  }
  async function addGift(name: string) {
    await page
      .getByRole("navigation", { name: "Wishlist sections" })
      .getByRole("link", { name: "Add a gift", exact: true })
      .click();
    const form = page.locator("#add-gift form");
    await form.getByLabel("Gift name", { exact: true }).fill(name);
    await form
      .getByLabel("Estimated price (₱, optional)", { exact: true })
      .fill("500");
    await form.getByRole("button", { name: "Add gift", exact: true }).click();
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
  }
  try {
    const { error: userError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (userError) throw userError;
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
    await visitor
      .getByRole("button", { name: "Customize wishlist", exact: true })
      .click();
    await visitor.getByText("Clay", { exact: true }).click();
    const staleTheme = visitor.getByRole("button", {
      name: "Save appearance",
      exact: true,
    });
    const staleEditPage = await second.newPage();
    await staleEditPage.goto(privatePath);
    await staleEditPage
      .locator("article.free-gift-editor")
      .first()
      .getByRole("button", { name: "Edit gift", exact: true })
      .click();
    const staleGift = staleEditPage.getByRole("dialog", {
      name: "Edit Original gift with photo",
      exact: true,
    });
    await staleGift
      .getByLabel("Gift name", { exact: true })
      .fill("Unauthorized stale change");
    await page.goto(privatePath);
    await expect(page.locator(".collection-heading")).toContainText("9 / 10");
    await page
      .getByRole("navigation", { name: "Wishlist sections" })
      .getByRole("link", { name: "Add a gift", exact: true })
      .click();
    await page
      .locator("#add-gift")
      .getByRole("tab", { name: "A cash gift", exact: true })
      .click();
    await page
      .getByLabel("Cash gift name", { exact: true })
      .fill("A cash gift counts as one");
    await page.getByRole("button", { name: "Add gift", exact: true }).click();
    await expect(page.locator(".collection-heading")).toContainText("10 / 10");
    expect(
      await page.evaluate(
        (key) => sessionStorage.getItem(key),
        "wishfully:gift:" + id,
      ),
    ).toBeNull();
    await expect(page.locator("#add-gift")).toContainText(
      "allows up to 10 items.",
    );
    await expect(
      page.getByRole("button", { name: "Add gift", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Open public wishlist", exact: true }),
    ).toHaveAttribute("href", "/wishlists/" + slug);
    await page
      .getByRole("button", { name: "Customize wishlist", exact: true })
      .click();
    await page.getByRole("dialog").getByText("Ocean", { exact: true }).click();
    await page
      .getByRole("button", { name: "Save appearance", exact: true })
      .click();
    await expect(page.getByRole("dialog").getByText(/^Saved:/)).toContainText(
      "Ocean",
    );
    await page
      .getByRole("button", {
        name: "Close customize your wishlist",
        exact: true,
      })
      .click();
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
    await passwordSignIn(page, "incorrect-password");
    await expect(page.locator("main").getByRole("alert")).toContainText(
      "Unable to sign in with those credentials.",
    );
    await passwordSignIn(page);
    await expect(page).toHaveURL(new RegExp("/wishlists/mine/" + id + "$"));
    await expect(page.locator(".collection-heading")).toContainText("10 / 20");
    const after = await rpc("read_owned_free_wishlist", { credential: hash });
    expect(after.expires_at).toBe(before.expires_at);
    expect(after.items.slice(0, 9)).toEqual(before.items);
    expect(after.theme).toBe("ocean");
    await staleTheme.click();
    await expect(visitor.getByRole("alert").first()).toContainText(
      "unavailable",
    );
    expect(
      (await rpc("read_owned_free_wishlist", { credential: hash })).theme,
    ).toBe("ocean");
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
      page.getByRole("button", { name: "Add gift", exact: true }),
    ).toHaveCount(0);
    const twentieth = page.locator("article.free-gift-editor").filter({
      has: page.getByRole("heading", { name: "Gift twenty", exact: true }),
    });
    await twentieth
      .getByRole("button", { name: "Edit gift", exact: true })
      .click();
    await page
      .getByRole("dialog")
      .getByLabel("Gift name", { exact: true })
      .fill("Gift twenty edited");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Save gift changes", exact: true })
      .click();
    await expect(
      page
        .getByRole("dialog")
        .getByRole("status")
        .filter({ hasText: "Gift saved." }),
    ).toContainText("Gift saved.");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /^Close edit/ })
      .click();
    const updated = page.locator("article.free-gift-editor").filter({
      has: page.getByRole("heading", {
        name: "Gift twenty edited",
        exact: true,
      }),
    });
    await updated
      .getByRole("button", { name: "Remove gift", exact: true })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Remove gift", exact: true })
      .click();
    await expect(page.locator(".collection-heading")).toContainText("19 / 20");
    await page
      .getByRole("button", { name: "Customize wishlist", exact: true })
      .click();
    await page.getByRole("dialog").getByText("Sage", { exact: true }).click();
    await page
      .getByRole("button", { name: "Save appearance", exact: true })
      .click();
    await expect(page.getByRole("dialog").getByText(/^Saved:/)).toContainText(
      "Sage",
    );
    await page
      .getByRole("button", {
        name: "Close customize your wishlist",
        exact: true,
      })
      .click();
    const exported = await (
      await page.request.get("/api/account/export")
    ).json();
    expect(exported.wishlists.map((w: { id: string }) => w.id)).toEqual([id]);
    expect(exported.wishlistItems).toHaveLength(19);
    expect(exported.wishlists[0].theme).toBe("sage");
    expect(JSON.stringify(exported)).not.toContain(hash);
    await visitor.goto(privatePath);
    await expect(visitor).toHaveURL(/\/login$/);
    await visitor.goto("/wishlists/" + slug);
    await expect(visitor.locator(".free-wishlist-public")).toHaveAttribute(
      "data-theme",
      "sage",
    );
    await expect(
      visitor.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    await expect(
      visitor.getByRole("button", { name: /add gift|reserve|save gift/i }),
    ).toHaveCount(0);
    await page.goto("/login");
    await expect(
      page.getByRole("button", {
        name: "Create a wishlist without an account",
        exact: true,
      }),
    ).toHaveCount(0);
    await page
      .getByRole("button", { name: "Create another wishlist", exact: true })
      .click();
    await expect(page).toHaveURL(/\/wishlists\/new$/);
    await page
      .getByLabel("Wishlist name", { exact: true })
      .fill("Account-created list");
    await page
      .getByRole("button", { name: "Continue to gifts", exact: true })
      .click();
    await expect(page).toHaveURL(/\/wishlists\/mine\/[a-f0-9-]+#add-gift$/);
    const extra = (
      await admin
        .from("free_wishlists")
        .select("id,slug,owner_id")
        .eq("id", new URL(page.url()).pathname.split("/").pop()!)
        .single()
    ).data!;
    listIDs.push(extra.id);
    slugs.push(extra.slug);
    expect(extra.owner_id).toBe(exported.account.id);
    await expect(
      page.getByRole("heading", {
        name: "Add your first gift",
        exact: true,
      }),
    ).toBeVisible();
    await page.goto("/wishlists/mine");
    await expect(
      page.getByRole("heading", { name: "Drafts 1", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Published 1", exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: test.info().outputPath("my-wishlists.png"),
      fullPage: true,
    });
    await page.getByRole("button", { name: /, account menu$/ }).click();
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(page).toHaveURL(/\/login$/);
    await visitor.goto("/login");
    await passwordSignIn(visitor);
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
  }
});

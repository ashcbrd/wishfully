import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomBytes, randomUUID } from "node:crypto";
import sharp from "sharp";
import { designTestAccount } from "./design-account";
import QRCode from "qrcode";
import { createMediaStorage } from "../src/server/media-store";

test("a creator builds a private draft with photos and cash gifts, publishes, edits and deletes it", async ({
  page,
}) => {
  test.setTimeout(120000);
  if (
    process.env.TEST_DATABASE_IS_DISPOSABLE !== "1" ||
    process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:54321"
  )
    throw new Error("Disposable default local backend required");
  const service = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
  const account = await designTestAccount(service);
  const address = randomBytes(2);
  await page.context().setExtraHTTPHeaders({
    "x-forwarded-for": `198.19.${address[0]}.${address[1]}`,
  });
  const title = "Draft verification " + randomUUID();
  let id = "",
    slug = "";
  try {
    await page.goto("/wishlists/new");
    const startButton = page.getByRole("button", {
      name: "Continue to gifts",
      exact: true,
    });
    await expect(startButton).toBeInViewport();
    await expect(
      page.getByLabel("A message for family and friends", { exact: false }),
    ).not.toBeVisible();
    await page
      .getByRole("button", { name: "Continue to gifts", exact: true })
      .click();
    await expect(
      page.getByLabel("Wishlist name", { exact: true }),
    ).toHaveAttribute("aria-invalid", "true");
    await page.getByLabel("Wishlist name", { exact: true }).fill(title);
    await page.getByText("Add a message (optional)", { exact: true }).click();
    await page
      .getByLabel("A message for family and friends", { exact: false })
      .fill("A saved draft note");
    await page
      .getByRole("link", {
        name: "See how to make a Christmas wishlist",
        exact: true,
      })
      .click();
    await expect(page).toHaveURL(/\/guides\/christmas-wishlist$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/wishlists\/new$/);
    await expect(page.getByLabel("Wishlist name", { exact: true })).toHaveValue(
      title,
    );
    await page
      .getByRole("button", { name: "Continue to gifts", exact: true })
      .click();
    await expect(
      page.getByRole("button", {
        name: "Copy private editing link",
        exact: true,
      }),
    ).toBeVisible();
    const editingURL = page.url();
    await expect(page).toHaveURL(/#add-gift$/);
    await expect(
      page.getByRole("button", { name: "Add gift", exact: true }),
    ).toBeInViewport();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex, nofollow",
    );
    await expect(
      page.locator('link[rel="canonical"], meta[property="og:url"]'),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Publish wishlist", exact: true }),
    ).toBeDisabled();
    await expect(
      page.getByRole("link", { name: "Open public wishlist", exact: true }),
    ).toHaveCount(0);
    const created = await service
      .from("free_wishlists")
      .select("id,slug,published_at")
      .eq("title", title)
      .single();
    if (created.error) throw created.error;
    id = created.data.id;
    slug = created.data.slug;
    expect(created.data.published_at).toBeNull();
    const publicPath = "/wishlists/" + slug;
    expect((await page.request.get("/api/wishlist-qr/" + slug)).status()).toBe(
      404,
    );
    expect((await page.request.get(publicPath + "/share-image")).status()).toBe(
      404,
    );

    const add = page.locator("#add-gift form");
    await add.getByRole("button", { name: "Add gift", exact: true }).click();
    await expect(add.getByLabel("Gift name", { exact: true })).toBeFocused();
    await add
      .getByLabel("Gift name", { exact: true })
      .fill("A thoughtful gift");
    await expect(add.getByLabel("Gift name", { exact: true })).toHaveValue(
      "A thoughtful gift",
    );
    await expect(
      add.getByLabel("Estimated price (₱, optional)", { exact: true }),
    ).toHaveValue("");
    await add
      .getByLabel("Store link (optional)", { exact: true })
      .fill("example.com/gift");
    const photo = await sharp({
      create: { width: 600, height: 400, channels: 3, background: "#ed95b5" },
    })
      .png()
      .toBuffer();
    await expect(
      add.getByRole("button", { name: "Upload gift photo", exact: true }),
    ).toBeVisible();
    await add.locator('input[name="image"]').setInputFiles({
      name: "gift.png",
      mimeType: "image/png",
      buffer: photo,
    });
    const crop = page.getByRole("dialog", { name: "Crop your gift photo" });
    await expect(
      crop.getByRole("img", { name: "Your square crop" }),
    ).toBeVisible();
    await crop.getByRole("button", { name: "Zoom in", exact: true }).click();
    await crop
      .getByRole("group", { name: "Photo crop position", exact: true })
      .press("ArrowRight");
    await crop
      .getByRole("button", { name: "Use this photo", exact: true })
      .click();
    await expect(crop).toHaveCount(0);
    await expect(add).toContainText("Ready to save.");
    const selected = add.getByRole("img", {
      name: "Selected gift photo preview",
    });
    await expect(selected).toBeVisible();
    const dimensions = await selected.evaluate((node) => ({
      width: (node as HTMLImageElement).naturalWidth,
      height: (node as HTMLImageElement).naturalHeight,
    }));
    expect(dimensions.width).toBeGreaterThan(0);
    expect(dimensions.width).toBe(dimensions.height);
    const selectedUrl = await selected.getAttribute("src");
    await add.getByRole("button", { name: "Adjust crop", exact: true }).click();
    await crop.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(selected).toHaveAttribute("src", selectedUrl!);
    await expect(add.getByLabel("Gift name", { exact: true })).toHaveValue(
      "A thoughtful gift",
    );
    await add.getByRole("button", { name: "Add gift", exact: true }).click();
    const first = page.locator("article.free-gift-editor").filter({
      has: page.getByRole("heading", {
        name: "A thoughtful gift",
        exact: true,
      }),
    });
    await expect(first).toBeVisible();
    await expect(first.getByRole("img")).not.toHaveJSProperty(
      "naturalWidth",
      0,
    );
    const imageRecord = await service
      .from("free_wishlist_items")
      .select("image_id,price")
      .eq("wishlist_id", id)
      .eq("name", "A thoughtful gift")
      .single();
    const imageID = imageRecord.data!.image_id;
    expect(imageRecord.data!.price).toBeNull();
    expect(imageID).toBeTruthy();
    expect(
      (await page.request.get("/api/wishlist-image/" + imageID)).status(),
    ).toBe(404);
    const privatePage = await page.request.get(publicPath);
    expect(await privatePage.text()).not.toContain("A thoughtful gift");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: test.info().outputPath("draft-editor.png"),
      fullPage: true,
    });

    await page
      .locator("#add-gift")
      .getByRole("tab", { name: "A cash gift", exact: true })
      .click();
    await expect(
      add.getByRole("button", {
        name: "Sign in to add a payment QR",
        exact: true,
      }),
    ).toBeVisible();
    await expect(add.locator('input[name="payment_qr"]')).toHaveCount(0);
    await account.signIn(page);
    await page.goto(editingURL);
    await page
      .locator("#add-gift")
      .getByRole("tab", { name: "A cash gift", exact: true })
      .click();
    await add
      .getByLabel("Cash gift name", { exact: true })
      .fill("A travel fund");
    const qrBuffer = await QRCode.toBuffer("wishfully-e2e-receiving-code", {
      width: 450,
      margin: 4,
    });
    await expect(
      add.getByRole("button", { name: "Upload payment QR", exact: true }),
    ).toBeVisible();
    await add
      .getByLabel("Wallet, bank or payment method", { exact: true })
      .fill("Maya");
    await add
      .getByLabel("Recipient name", { exact: true })
      .fill("Sample Recipient");
    await add.locator('input[name="payment_qr"]').setInputFiles({
      name: "receiving.png",
      mimeType: "image/png",
      buffer: qrBuffer,
    });
    // Consent remains required even when the rest of setup happens in one save.
    await add.getByRole("button", { name: "Add gift", exact: true }).click();
    await expect(add.locator('input[name="visibility"]')).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await add.locator('input[name="visibility"]').check();
    await add.getByRole("button", { name: "Add gift", exact: true }).click();
    const cash = page.locator("article.free-gift-editor").filter({
      has: page.getByRole("heading", { name: "A travel fund", exact: true }),
    });
    await expect(cash).toBeVisible();
    await expect(
      cash.getByRole("heading", { name: "A travel fund", exact: true }),
    ).toBeFocused();
    await expect(
      page.getByRole("link", { name: "Review and publish", exact: true }),
    ).toBeVisible();
    const originalViewport = page.viewportSize()!;
    await page.setViewportSize({ width: 320, height: 740 });
    await cash
      .getByRole("button", { name: "Remove gift", exact: true })
      .focus();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.setViewportSize(originalViewport);
    await cash
      .getByRole("button", { name: "Receiving details", exact: true })
      .click();
    const receiving = page.getByRole("dialog", {
      name: "Receiving details for A travel fund",
      exact: true,
    });
    const methodForm = receiving.locator("form").filter({
      has: page.getByRole("button", {
        name: "Add payment method",
        exact: true,
      }),
    });
    const method = receiving
      .locator(".payment-method")
      .filter({ hasText: "Maya" });
    await expect(method.getByRole("img")).not.toHaveJSProperty(
      "naturalWidth",
      0,
    );
    const editMethod = method.getByRole("button", {
      name: "Edit payment details",
      exact: true,
    });
    await editMethod.click();
    const methodDialog = page.getByRole("dialog", {
      name: "Edit Maya",
      exact: true,
    });
    await methodDialog
      .getByLabel("Recipient name", { exact: true })
      .fill("Updated Recipient");
    await methodDialog.getByRole("checkbox").check();
    await methodDialog
      .getByRole("button", { name: "Save payment details", exact: true })
      .click();
    await expect(methodDialog).toHaveCount(0);
    await expect(receiving).toBeVisible();
    await expect(editMethod).toBeFocused();
    await editMethod.click();
    await expect(
      methodDialog.getByLabel("Recipient name", { exact: true }),
    ).toHaveValue("Updated Recipient");
    await methodDialog.press("Escape");
    await expect(methodDialog).toHaveCount(0);
    await expect(receiving).toBeVisible();
    await expect(editMethod).toBeFocused();
    await editMethod.click();
    await methodDialog.getByRole("button", { name: "Close edit maya" }).click();
    await expect(editMethod).toBeFocused();
    await methodForm
      .getByLabel("Wallet, bank or payment method", { exact: true })
      .fill("My community bank");
    await methodForm
      .getByLabel("Recipient name", { exact: true })
      .fill("Sample Recipient");
    await methodForm
      .getByLabel("Account or mobile number (optional)", { exact: true })
      .fill("0011223344");
    await methodForm.getByRole("checkbox").check();
    await methodForm
      .getByRole("button", { name: "Add payment method", exact: true })
      .click();
    await expect(
      receiving.getByText("My community bank", { exact: true }),
    ).toBeVisible();
    await receiving
      .getByRole("button", {
        name: "Close receiving details for a travel fund",
        exact: true,
      })
      .click();
    await expect(
      cash.getByRole("button", { name: "Receiving details", exact: true }),
    ).toBeFocused();
    await expect(page.locator(".collection-heading")).toContainText("2 / 10");
    await page
      .getByRole("button", { name: "Publish wishlist", exact: true })
      .click();
    await expect(
      page.getByRole("link", { name: "Open public wishlist", exact: true }),
    ).toHaveAttribute("href", publicPath);
    await expect(page.locator("#wishlist-sharing")).toBeFocused();
    await expect(
      page.getByRole("button", { name: "Copy link", exact: true }),
    ).toBeInViewport();
    expect(
      (await page.request.get("/api/wishlist-image/" + imageID)).status(),
    ).toBe(200);
    expect((await page.request.get(publicPath + "/share-image")).status()).toBe(
      200,
    );

    await first.getByRole("button", { name: "Edit gift", exact: true }).click();
    const edit = page.getByRole("dialog", {
      name: "Edit A thoughtful gift",
      exact: true,
    });
    const price = edit.getByLabel("Estimated price (₱, optional)", {
      exact: true,
    });
    await expect(price).toHaveValue("");
    await price.fill("1299.50");
    await edit
      .getByRole("button", { name: "Save gift changes", exact: true })
      .click();
    await expect(first).toContainText("Around ₱1,299.50");
    await expect(edit).toHaveCount(0);
    await expect(
      first.getByRole("button", { name: "Edit gift", exact: true }),
    ).toBeFocused();
    expect(await (await page.request.get(publicPath)).text()).toContain(
      "Around ",
    );
    expect(await (await page.request.get(publicPath)).text()).toContain(
      "₱1,299.50",
    );
    await first.getByRole("button", { name: "Edit gift", exact: true }).click();
    await expect(price).toHaveValue("1299.5");
    await price.fill("");
    await edit
      .getByRole("button", { name: "Save gift changes", exact: true })
      .click();
    await expect(first).not.toContainText("₱");
    await expect(edit).toHaveCount(0);
    await first.getByRole("button", { name: "Edit gift", exact: true }).click();
    await expect(price).toHaveValue("");
    await expect(
      edit.getByRole("button", { name: "Upload gift photo", exact: true }),
    ).toBeVisible();
    await page.screenshot({ path: test.info().outputPath("gift-dialog.png") });
    await edit
      .getByRole("button", {
        name: "Close edit a thoughtful gift",
        exact: true,
      })
      .click();
    const editGift = first.getByRole("button", {
      name: "Edit gift",
      exact: true,
    });
    await expect(editGift).toBeFocused();
    await editGift.press("Enter");
    await page.getByRole("dialog").press("Escape");
    await expect(editGift).toBeFocused();
    await page.goto("/wishlists/new");
    const resume = page.getByRole("link", {
      name: "Continue editing " + title,
      exact: true,
    });
    await expect(resume).toHaveAttribute(
      "href",
      /^\/wishlists\/open#[a-f0-9]{64}$/,
    );
    const privateLink = (await resume.getAttribute("href"))!;
    await page.context().clearCookies();
    await page.goto(publicPath);
    await expect(
      page.getByRole("heading", { name: "A thoughtful gift", exact: true }),
    ).toBeVisible();
    await expect(page.locator("form")).toHaveCount(0);
    const publicGift = page.locator("article.gift-card").filter({
      has: page.getByRole("heading", {
        name: "A thoughtful gift",
        exact: true,
      }),
    });
    await expect(publicGift).not.toContainText("₱");
    await expect(publicGift).not.toContainText("Around");
    await expect(
      page.getByRole("img", { name: "A thoughtful gift", exact: true }),
    ).not.toHaveJSProperty("naturalWidth", 0);
    {
      await page
        .getByRole("button", {
          name: "View details for A thoughtful gift",
          exact: true,
        })
        .click();
      const giftDialog = page.getByRole("dialog", {
        name: "A thoughtful gift",
        exact: true,
      });
      await expect(giftDialog).not.toContainText("₱");
      await expect(
        giftDialog.getByText("No estimated price added.", { exact: true }),
      ).toBeVisible();
      await giftDialog.press("Escape");
      await page
        .getByRole("button", {
          name: "View details for A travel fund",
          exact: true,
        })
        .click();
    }
    const publicCash = page
      .getByRole("dialog", { name: "A travel fund", exact: true })
      .locator("article.cash-gift-card");
    const singleProduct = await publicGift.evaluate((el) => ({
      width: el.getBoundingClientRect().width,
      imageWidth: el.querySelector("img")!.getBoundingClientRect().width,
      imageHeight: el.querySelector("img")!.getBoundingClientRect().height,
    }));
    // Gallery cards fill the available row; their photos stay compact.
    expect(singleProduct.imageWidth).toBeLessThanOrEqual(singleProduct.width);
    expect(singleProduct.imageHeight).toBeCloseTo(singleProduct.imageWidth, 0);
    await publicCash.getByText("Maya", { exact: true }).click();
    const qrPath = await publicCash
      .getByRole("link", { name: "Download payment QR", exact: true })
      .getAttribute("href");
    const received = await page.request.get(qrPath!);
    expect(received.headers()["content-type"]).toBe("image/png");
    expect(
      (
        await sharp(await received.body())
          .removeAlpha()
          .raw()
          .toBuffer()
      ).equals(await sharp(qrBuffer).removeAlpha().raw().toBuffer()),
    ).toBe(true);
    await publicCash.getByText("My community bank", { exact: true }).click();
    await expect(
      publicCash.getByText("0011223344", { exact: true }),
    ).toBeVisible();
    // Payment controls remain usable inside gift details.
    {
      const bounds = await publicCash.evaluate((el) => ({
        card: el.getBoundingClientRect().width,
        collection: el.parentElement!.getBoundingClientRect().width,
        overflow: el.scrollWidth > el.clientWidth,
      }));
      expect(bounds.card).toBeLessThanOrEqual(bounds.collection);
      expect(bounds.overflow).toBe(false);
      for (const action of await publicCash
        .locator("a[download], button")
        .filter({ visible: true })
        .all()) {
        await expect(action).toBeVisible();
        expect((await action.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      }
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect((await page.request.get("/api/wishlist-qr/" + slug)).status()).toBe(
      200,
    );
    await page.goto(privateLink);
    await expect(page).toHaveURL(
      new URL(editingURL).origin + new URL(editingURL).pathname,
    );
    await page
      .getByRole("button", { name: `Delete ${title}`, exact: true })
      .click();
    const deletion = page.getByRole("dialog", {
      name: "Delete this wishlist?",
      exact: true,
    });
    await deletion
      .getByLabel("Type DELETE to confirm", { exact: true })
      .fill("DELETE");
    await deletion
      .getByRole("button", { name: "Delete wishlist permanently", exact: true })
      .click();
    await expect(page).toHaveURL(/\/wishlists\/new$/);
    await expect(
      page.getByRole("button", {
        name: "Copy private editing link",
        exact: true,
      }),
    ).toHaveCount(0);
    expect((await page.request.get("/api/wishlist-qr/" + slug)).status()).toBe(
      404,
    );
    expect((await page.request.get(publicPath + "/share-image")).status()).toBe(
      404,
    );
    expect((await page.request.get(qrPath!)).status()).toBe(404);
  } finally {
    await account.remove();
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
        const { error } = await createMediaStorage(service, process.env)
          .from("free-wishlist-media")
          .remove(paths);
        if (error) throw error;
        await service.from("free_wishlist_images").delete().in("path", paths);
      }
      await service
        .from("free_wishlist_tombstones")
        .delete()
        .eq("slug", listSlug);
    }
  }
});

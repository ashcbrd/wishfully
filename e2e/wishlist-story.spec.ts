import { designTestAccount } from "./design-account";
import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import QRCode from "qrcode";
import { storyDesigns, type StoryQR } from "../src/domain/story-designs";

test("Story designs export only the public wishlist QR and recover from failures", async ({
  page,
}, testInfo) => {
  test.setTimeout(240000);
  if (
    process.env.TEST_DATABASE_IS_DISPOSABLE !== "1" ||
    process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:54321"
  )
    throw new Error("Disposable default local backend required");
  const service = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
  const address = randomBytes(2);
  await page.context().setExtraHTTPHeaders({
    "x-forwarded-for": `198.19.${address[0]}.${address[1]}`,
  });
  const title =
    "Christmas wishes for family and friends " + randomUUID() + " 🎁";
  const account = await designTestAccount(service);
  let slug = "";
  let qrRequests = 0;
  page.on("request", (request) => {
    if (request.url().includes("/api/wishlist-qr/")) qrRequests++;
  });
  try {
    await page.goto("/wishlists/new");
    await page.getByLabel("Wishlist name", { exact: true }).fill(title);
    await page
      .getByRole("button", { name: "Continue to gifts", exact: true })
      .click();
    await page
      .locator("#add-gift")
      .getByLabel("Gift name", { exact: true })
      .fill("Story gift");
    await page
      .locator("#add-gift")
      .getByLabel("Estimated price (₱, optional)", { exact: true })
      .fill("500");
    await page.getByRole("button", { name: "Add gift", exact: true }).click();
    await page
      .getByRole("button", { name: "Publish wishlist", exact: true })
      .click();
    const publicLink = page.getByRole("link", {
      name: "Open public wishlist",
      exact: true,
    });
    await expect(publicLink).toBeVisible();
    const publicPath = (await publicLink.getAttribute("href"))!;
    slug = publicPath.split("/").pop()!;
    const launcher = page.getByRole("button", {
      name: "Create a Story image",
      exact: true,
    });
    // Anonymous users can export a free design, but protected exports require
    // an authenticated account. Unlocking keeps the same public wishlist.
    await launcher.click();
    const initialDialog = page.getByRole("dialog", {
      name: "Your wishlist, ready for Stories.",
    });
    await expect(
      initialDialog.getByRole("button", {
        name: "Download Story PNG",
        exact: true,
      }),
    ).toBeEnabled();
    await expect(
      initialDialog.getByRole("radio", { name: "Soft fold", exact: true }),
    ).toBeChecked();
    await expect(
      initialDialog.getByText("Free with an account", { exact: true }),
    ).toHaveCount(11);
    await initialDialog
      .getByRole("textbox", { name: /^Occasion label/ })
      .fill("For my favourite people");
    await initialDialog
      .getByRole("textbox", { name: /^Personal note/ })
      .fill("A few ideas for my birthday.");
    for (const design of storyDesigns.filter(
      (option) => option.id !== "soft-arch",
    )) {
      await initialDialog.getByText(design.name, { exact: true }).click();
      await expect(
        initialDialog.getByRole("button", {
          name: "Download Story PNG",
          exact: true,
        }),
      ).toHaveCount(0);
      await expect(
        initialDialog.getByRole("button", {
          name: "Unlock with a free account",
          exact: true,
        }),
      ).toBeVisible();
      await expect(
        initialDialog.getByRole("img", {
          name: `${design.name} Story preview:`,
          exact: false,
        }),
      ).toHaveJSProperty("naturalWidth", 432);
      await expect(
        initialDialog.getByRole("img", { name: /Story preview:/ }),
      ).toHaveAttribute(
        "alt",
        /For my favourite people.*Christmas wishes for family and friends.*A few ideas for my birthday.*Preview QR only/,
      );
    }
    await initialDialog
      .getByRole("textbox", { name: /^Story headline/ })
      .fill("Mia’s birthday wishes");
    await initialDialog.getByText("Ocean", { exact: true }).click();
    const guestPreview = initialDialog.getByRole("img", {
      name: /Story preview:/,
    });
    await expect(guestPreview).toHaveAttribute(
      "alt",
      /Mia’s birthday wishes.*Ocean colors/,
    );
    const previousImage = await guestPreview.getAttribute("src");
    // Failed personalized requests expose a retry, never a full-size download.
    await page.route(`**/api/wishlist-story/${slug}?preview=1`, (route) =>
      route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ message: "Preview temporarily unavailable." }),
      }),
    );
    await initialDialog
      .getByRole("textbox", { name: /^Personal note/ })
      .fill("A birthday hint, just for you.");
    await expect(initialDialog.getByRole("alert")).toContainText(
      "Preview temporarily unavailable",
    );
    await page.unroute(`**/api/wishlist-story/${slug}?preview=1`);
    await initialDialog
      .getByRole("button", { name: "Try again", exact: true })
      .click();
    await expect(guestPreview).toHaveAttribute(
      "alt",
      /A birthday hint, just for you/,
    );
    await expect(guestPreview).not.toHaveAttribute("src", previousImage!);
    await expect(guestPreview).toHaveJSProperty("naturalWidth", 432);
    if (testInfo.project.name === "chromium") {
      for (const width of [1440, 1280, 820, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 1000 });
        expect(
          await initialDialog.evaluate(
            (element) => element.scrollWidth <= element.clientWidth,
          ),
        ).toBe(true);
        await initialDialog
          .getByRole("button", {
            name: "Unlock with a free account",
            exact: true,
          })
          .scrollIntoViewIfNeeded();
        await expect(
          initialDialog.getByRole("button", {
            name: "Unlock with a free account",
            exact: true,
          }),
        ).toBeInViewport();
      }
      await page.setViewportSize({ width: 1440, height: 1000 });
    }
    await initialDialog.evaluate((element) => element.scrollTo(0, 0));
    await page.screenshot({
      path: testInfo.outputPath("personalized-guest-story.png"),
    });
    await initialDialog.getByText("Unwrapped", { exact: true }).click();
    await expect(
      initialDialog.getByRole("button", {
        name: "Download Story PNG",
        exact: true,
      }),
    ).toHaveCount(0);
    const denied = await page.request.post(`/api/wishlist-story/${slug}`, {
      headers: { Origin: process.env.APP_ORIGIN! },
      data: {
        design: "unwrapped",
        theme: "wishfully",
        text: { label: "", headline: "", note: "" },
      },
    });
    expect(denied.status()).toBe(401);
    await initialDialog
      .getByRole("button", { name: "Unlock with a free account", exact: true })
      .click();
    await page.waitForURL("**/login");
    await account.signIn(page);
    await page.waitForURL(/\/wishlists\/mine\/[a-f0-9-]{36}(?:\?|$)/);
    const accountEditor = page.url().split("?")[0];
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(
      page.getByRole("textbox", { name: /^Story headline/ }),
    ).toHaveValue("Mia’s birthday wishes");
    await expect(
      page.getByRole("textbox", { name: /^Personal note/ }),
    ).toHaveValue("A birthday hint, just for you.");
    await expect(
      page.getByRole("radio", { name: "Ocean", exact: true }),
    ).toBeChecked();
    await expect(
      page.getByRole("button", { name: "Download Story PNG", exact: true }),
    ).toBeEnabled();
    await page
      .getByRole("button", { name: "Close Story designer", exact: true })
      .click();
    // Linux runners may not have Arial, used by Next's fallback font face.
    // Reproduce that missing local fallback on every platform, with Nunito intact.
    await page.evaluate(() => {
      const primary = getComputedStyle(document.body).fontFamily.split(",")[0];
      document.fonts.add(
        new FontFace(
          "MissingStoryFallback",
          'local("WishfullyFontThatDoesNotExist")',
        ),
      );
      document.body.style.fontFamily = `${primary}, MissingStoryFallback, sans-serif`;
    });
    await launcher.click();
    const dialog = page.getByRole("dialog", {
      name: "Your wishlist, ready for Stories.",
    });
    await expect(dialog).toBeVisible();
    const download = dialog.getByRole("button", {
      name: "Download Story PNG",
      exact: true,
    });
    await expect(download).toBeEnabled();
    await expect(
      dialog
        .getByRole("group", { name: "Choose a design", exact: true })
        .getByRole("radio"),
    ).toHaveCount(12);
    await expect(
      dialog
        .getByRole("group", { name: "Color palette", exact: true })
        .getByRole("radio"),
    ).toHaveCount(6);

    await expect(
      dialog.getByRole("group", { name: "Choose a style", exact: true }),
    ).toHaveCount(0);
    await expect(dialog.getByRole("tab")).toHaveCount(0);
    await expect(
      dialog.getByRole("radio", { name: /Classic|Fine frame|Formal/ }),
    ).toHaveCount(0);

    // The endpoint must encode exactly the public URL. Exported symbols are checked below.
    const qrResponse = await page.request.get(`/api/wishlist-qr/${slug}`);
    expect(qrResponse.ok()).toBe(true);
    const qr = await qrResponse.body();
    const expectedQR = await QRCode.toBuffer(
      `${process.env.APP_ORIGIN || "http://127.0.0.1:3000"}${publicPath}`,
      { width: 512, margin: 4, errorCorrectionLevel: "M" },
    );
    expect(qr.equals(expectedQR)).toBe(true);
    const expectedModules = QRCode.create(
      `${process.env.APP_ORIGIN || "http://127.0.0.1:3000"}${publicPath}`,
      { errorCorrectionLevel: "M" },
    ).modules;
    // Check every module and all four quiet-zone rows after scaling/rotation.
    // The URL above is independently constructed from the public path, never an editor link.
    async function assertPublicQR(png: Buffer, position: StoryQR) {
      const { data, info } = await sharp(png)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      const { x, y, size, angle, cx, cy, offsetY } = position;
      const radians = (angle * Math.PI) / 180;
      const count = expectedModules.size;
      const mismatches: number[][] = [];
      for (let row = -4; row < count + 4; row++) {
        for (let column = -4; column < count + 4; column++) {
          const localX = x + ((column + 4.5) * size) / (count + 8);
          const localY = y + ((row + 4.5) * size) / (count + 8);
          const px = Math.round(
            cx +
              (localX - cx) * Math.cos(radians) -
              (localY - cy) * Math.sin(radians),
          );
          const py = Math.round(
            offsetY +
              cy +
              (localX - cx) * Math.sin(radians) +
              (localY - cy) * Math.cos(radians),
          );
          const offset = (py * info.width + px) * 4;
          const isDark =
            data[offset] + data[offset + 1] + data[offset + 2] < 384;
          const expected =
            row >= 0 && row < count && column >= 0 && column < count
              ? !!expectedModules.get(row, column)
              : false;
          if (isDark !== expected) mismatches.push([row, column]);
        }
      }
      expect(
        mismatches,
        "Every public QR module and its quiet zone must match",
      ).toEqual([]);
    }
    const designs = storyDesigns;
    // Use the approved preview copy for exported visual comparison; the actual
    // wishlist title stays unique and reset/fallback behavior is checked below.
    await dialog
      .getByRole("textbox", { name: /^Story headline/ })
      .fill("Mia’s birthday wishes");
    await dialog
      .getByRole("textbox", { name: /^Occasion label/ })
      .fill("For my favourite people");
    await dialog
      .getByRole("textbox", { name: /^Personal note/ })
      .fill(
        "Only if you’re looking for ideas. Here are a few things I’d love.",
      );
    // The guest's Ocean choice was restored above. Start the export comparison
    // from Wishfully so each alternate palette is compared against its baseline.
    await dialog.getByText("Wishfully", { exact: true }).click();
    const images = new Set<string>();
    for (const { name, id, qr: position } of designs) {
      // Click the visible custom label. Native radios remain semantic and visually hidden.
      await dialog.getByText(name, { exact: true }).click();
      await expect(
        dialog.getByRole("radio", { name, exact: true }),
      ).toBeChecked();
      await expect(download).toBeEnabled();
      const pending = page.waitForEvent("download");
      await download.click();
      const file = await pending;
      expect(file.suggestedFilename()).toBe(`wishfully-${id}-story.png`);
      const path = testInfo.outputPath(`${id}.png`);
      await file.saveAs(path);
      const png = await readFile(path);
      const metadata = await sharp(png).metadata();
      expect([metadata.width, metadata.height, metadata.format]).toEqual([
        1080,
        1920,
        "png",
      ]);
      await assertPublicQR(png, position);
      images.add(png.toString("base64"));
      await testInfo.attach(`${name} Story`, {
        path,
        contentType: "image/png",
      });
      const requestsBeforeColors = qrRequests;
      for (const color of ["Ocean", "Sage", "Lilac", "Sunshine", "Clay"]) {
        await dialog.getByText(color, { exact: true }).click();
        await expect(
          dialog.getByRole("radio", { name: color, exact: true }),
        ).toBeChecked();
        await expect(download).toBeEnabled();
        const themedDownload = page.waitForEvent("download");
        await download.click();
        const themedPath = testInfo.outputPath(
          `${id}-${color.toLowerCase()}.png`,
        );
        await (await themedDownload).saveAs(themedPath);
        const themed = await readFile(themedPath);
        expect(themed.equals(png)).toBe(false);
        await assertPublicQR(themed, position);
      }
      expect(qrRequests).toBe(requestsBeforeColors);
      await dialog.getByText("Wishfully", { exact: true }).click();
      await expect(download).toBeEnabled();
    }
    expect(images.size).toBe(12);
    await dialog.getByText("Little keepsake", { exact: true }).click();
    await expect(download).toBeEnabled();

    const requestsBeforeText = qrRequests;
    const label = dialog.getByRole("textbox", { name: /^Occasion label/ });
    const headline = dialog.getByRole("textbox", { name: /^Story headline/ });
    const note = dialog.getByRole("textbox", { name: /^Personal note/ });
    await expect(label).toHaveAttribute("data-text-limit", "36");
    await expect(headline).toHaveAttribute("data-text-limit", "120");
    await expect(note).toHaveAttribute("data-text-limit", "100");
    await label.fill("x".repeat(37));
    await expect(label).toHaveValue("x".repeat(37));
    await expect(download).toBeDisabled();
    await label.fill("For my favourite people 💛");
    await headline.fill("Little wishes for a happy Christmas");
    await note.fill(
      "Your company is the best gift. Here are a few ideas if you’d like to bring something.",
    );
    await expect(download).toBeEnabled();
    const preview = dialog.getByRole("img", { name: /Story preview:/ });
    await expect(preview).toHaveAttribute(
      "alt",
      /For my favourite people 💛.*Little wishes for a happy Christmas/,
    );
    const customDownload = page.waitForEvent("download");
    await download.click();
    const customFile = await customDownload;
    const customPath = testInfo.outputPath("personalized.png");
    await customFile.saveAs(customPath);
    const custom = await readFile(customPath);
    expect(images.has(custom.toString("base64"))).toBe(false);
    await assertPublicQR(
      custom,
      designs.find((item) => item.id === "keepsake")!.qr,
    );
    expect(qrRequests).toBe(requestsBeforeText);

    // One radio group moves from illustrated to minimal designs, then wraps.
    await dialog
      .getByRole("radio", { name: "Little keepsake", exact: true })
      .focus();
    await page.keyboard.press("ArrowRight");
    await expect(
      dialog.getByRole("radio", { name: "The personal edit", exact: true }),
    ).toBeChecked();
    await expect(download).toBeEnabled();
    await expect(label).toHaveValue("For my favourite people 💛");
    await dialog.getByText("Ocean", { exact: true }).click();
    await dialog
      .getByRole("radio", { name: "The personal edit", exact: true })
      .focus();
    for (const name of ["Soft fold", "Ribbon tag", "After hours"]) {
      await page.keyboard.press("ArrowRight");
      await expect(
        dialog.getByRole("radio", { name, exact: true }),
      ).toBeChecked();
    }
    await page.keyboard.press("ArrowRight");
    await expect(
      dialog.getByRole("radio", { name: "Unwrapped", exact: true }),
    ).toBeChecked();
    await page.keyboard.press("ArrowLeft");
    await expect(
      dialog.getByRole("radio", { name: "After hours", exact: true }),
    ).toBeChecked();
    await expect(label).toHaveValue("For my favourite people 💛");
    await expect(
      dialog.getByRole("radio", { name: "Ocean", exact: true }),
    ).toBeChecked();
    await expect(download).toBeEnabled();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(launcher).toBeFocused();
    // React restores scrolling in the dialog's effect cleanup after unmount.
    await expect(page.locator("body")).not.toHaveCSS("overflow", "hidden");
    await launcher.click();
    await expect(
      dialog.getByRole("radio", { name: "After hours", exact: true }),
    ).toBeChecked();
    await expect(
      dialog.getByRole("radio", { name: "Ocean", exact: true }),
    ).toBeChecked();
    await expect(label).toHaveValue("For my favourite people 💛");
    await expect(headline).toHaveValue("Little wishes for a happy Christmas");
    await expect(download).toBeEnabled();
    await dialog
      .getByRole("button", { name: "Birthday wishes", exact: true })
      .click();
    await expect(label).toHaveValue("Birthday wishes");
    await label.fill("");
    await note.fill("");
    await headline.fill("W".repeat(120));
    for (const name of ["Unwrapped", "The personal edit", "After hours"]) {
      await dialog.getByText(name, { exact: true }).click();
      await expect(download).toBeEnabled();
      await expect(preview).toHaveAttribute("alt", /W{120}/);
      const maxDownload = page.waitForEvent("download");
      await download.click();
      await (
        await maxDownload
      ).saveAs(testInfo.outputPath(`long-headline-${name}.png`));
    }
    await dialog
      .getByRole("button", { name: "Reset text", exact: true })
      .click();
    await expect(label).toHaveValue("A little hint");
    await expect(headline).toHaveValue("");
    await expect(download).toBeEnabled();
    await expect(preview).toHaveAttribute(
      "alt",
      new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
    );
    const { data: original, error: readError } = await service
      .from("free_wishlists")
      .select("title,theme")
      .eq("slug", slug)
      .single();
    if (readError) throw readError;
    expect(original.title).toBe(title);
    expect(original.theme).toBe("wishfully");
    await dialog
      .getByRole("button", { name: "Close Story designer", exact: true })
      .click();

    // A failed QR fetch must keep export disabled until a successful retry.
    await page.route(`**/api/wishlist-qr/${slug}`, (route) => route.abort());
    await launcher.click();
    await expect(dialog.getByRole("alert")).toBeVisible();
    await expect(download).toBeDisabled();
    await page.unroute(`**/api/wishlist-qr/${slug}`);
    await dialog
      .getByRole("button", { name: "Try again", exact: true })
      .click();
    await expect(download).toBeEnabled();
    await dialog
      .getByRole("button", { name: "Close Story designer", exact: true })
      .click();

    await page.goto(publicPath);
    await expect(launcher).toHaveCount(0);
    await page.goto(accountEditor);
    await launcher.click();
    await expect(download).toBeEnabled();
    await dialog.getByText("How to post your Story", { exact: true }).click();
    await expect(
      dialog.getByRole("button", { name: "Copy wishlist link", exact: true }),
    ).toBeVisible();
    expect(
      await dialog.evaluate(
        (element) => element.scrollWidth <= element.clientWidth,
      ),
    ).toBe(true);
    await dialog
      .getByRole("button", { name: "Close Story designer", exact: true })
      .click();
    const { error } = await service
      .from("free_wishlists")
      .update({ expires_at: new Date(Date.now() - 1000).toISOString() })
      .eq("slug", slug);
    if (error) throw error;
    await launcher.click();
    await expect(dialog.getByRole("alert")).toContainText(
      "no longer available",
    );
    await expect(download).toBeDisabled();
  } finally {
    const { data } = await service
      .from("free_wishlists")
      .select("slug")
      .eq("title", title);
    const slugs = [
      ...new Set([
        ...(data ?? []).map((list) => list.slug),
        ...(slug ? [slug] : []),
      ]),
    ];
    if (slugs.length) {
      const { error } = await service
        .from("free_wishlists")
        .delete()
        .in("slug", slugs);
      if (error) throw error;
      const { error: cleanupError } = await service
        .from("free_wishlist_tombstones")
        .delete()
        .in("slug", slugs);
      if (cleanupError) throw cleanupError;
    }
    await account.remove();
  }
});

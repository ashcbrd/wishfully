import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import QRCode from "qrcode";

test("Story designs export only the public wishlist QR and recover from failures", async ({
  page,
}, testInfo) => {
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
  const address = randomBytes(2);
  await page.context().setExtraHTTPHeaders({
    "x-forwarded-for": `198.19.${address[0]}.${address[1]}`,
  });
  const title =
    "Christmas wishes for family and friends " + randomUUID() + " 🎁";
  let slug = "";
  let qrRequests = 0;
  page.on("request", (request) => {
    if (request.url().includes("/api/wishlist-qr/")) qrRequests++;
  });
  try {
    await page.goto("/wishlists/new");
    await page.getByLabel("Wishlist name", { exact: true }).fill(title);
    await page
      .getByRole("button", { name: "Create my wishlist draft", exact: true })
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
    ).toHaveCount(6);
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

    // The export must retain every pixel of the server's public QR, including its margin.
    const qrResponse = await page.request.get(`/api/wishlist-qr/${slug}`);
    expect(qrResponse.ok()).toBe(true);
    const qr = await qrResponse.body();
    const expectedQR = await QRCode.toBuffer(
      `${process.env.APP_ORIGIN || "http://127.0.0.1:3000"}${publicPath}`,
      { width: 512, margin: 4, errorCorrectionLevel: "M" },
    );
    expect(qr.equals(expectedQR)).toBe(true);
    const expectedPixels = await sharp(qr).ensureAlpha().raw().toBuffer();
    const designs = [
      ["Gift wrap", "ribbon", 390, 1060],
      ["With love", "heart", 140, 1060],
      ["Celebration", "party", 120, 1070],
      ["Merry wishes", "merry", 284, 1050],
      ["Essential", "essential", 284, 1080],
      ["Color note", "color-note", 284, 1104],
    ] as const;
    const images = new Set<string>();
    for (const [name, id, left, top] of designs) {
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
      const pixels = await sharp(png)
        .extract({ left, top, width: 512, height: 512 })
        .ensureAlpha()
        .raw()
        .toBuffer();
      expect(pixels.equals(expectedPixels)).toBe(true);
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
        expect(
          (
            await sharp(themed)
              .extract({ left, top, width: 512, height: 512 })
              .ensureAlpha()
              .raw()
              .toBuffer()
          ).equals(expectedPixels),
        ).toBe(true);
      }
      expect(qrRequests).toBe(requestsBeforeColors);
      await dialog.getByText("Wishfully", { exact: true }).click();
      await expect(download).toBeEnabled();
    }
    expect(images.size).toBe(6);
    await dialog.getByText("Merry wishes", { exact: true }).click();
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
    expect(
      (
        await sharp(custom)
          .extract({ left: 284, top: 1050, width: 512, height: 512 })
          .ensureAlpha()
          .raw()
          .toBuffer()
      ).equals(expectedPixels),
    ).toBe(true);
    expect(qrRequests).toBe(requestsBeforeText);

    // One radio group moves from illustrated to minimal designs, then wraps.
    await dialog
      .getByRole("radio", { name: "Merry wishes", exact: true })
      .focus();
    await page.keyboard.press("ArrowRight");
    await expect(
      dialog.getByRole("radio", { name: "Essential", exact: true }),
    ).toBeChecked();
    await expect(download).toBeEnabled();
    await expect(label).toHaveValue("For my favourite people 💛");
    await dialog.getByText("Ocean", { exact: true }).click();
    await dialog.getByRole("radio", { name: "Essential", exact: true }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(
      dialog.getByRole("radio", { name: "Color note", exact: true }),
    ).toBeChecked();
    await page.keyboard.press("ArrowRight");
    await expect(
      dialog.getByRole("radio", { name: "Gift wrap", exact: true }),
    ).toBeChecked();
    await page.keyboard.press("ArrowLeft");
    await expect(
      dialog.getByRole("radio", { name: "Color note", exact: true }),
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
      dialog.getByRole("radio", { name: "Color note", exact: true }),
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
    for (const name of ["Gift wrap", "Essential", "Color note"]) {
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
  }
});

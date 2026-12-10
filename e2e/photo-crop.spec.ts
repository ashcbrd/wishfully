import { test, expect } from "@playwright/test";
import sharp from "sharp";
import { wishlistFixture } from "./wishlist-fixture";

test("square crop and selected preview fit phone, tablet, laptop and desktop", async ({
  page,
  isMobile,
}) => {
  test.skip(
    isMobile,
    "Explicit six-width matrix; the full creator flow also runs with touch.",
  );
  test.setTimeout(120000);
  const fixture = await wishlistFixture();
  const buffer = await sharp({
    create: { width: 900, height: 600, channels: 3, background: "#ed95b5" },
  })
    .png()
    .toBuffer();
  try {
    for (const [width, height] of [
      [320, 740],
      [390, 844],
      [768, 1024],
      [820, 1180],
      [1280, 800],
      [1440, 900],
    ]) {
      await page.setViewportSize({ width, height });
      await page.goto("/wishlists/edit/" + fixture.token);
      const photo = page.locator('#add-gift input[name="image"]');
      await photo.setInputFiles({
        name: "crop.png",
        mimeType: "image/png",
        buffer,
      });
      const crop = page.getByRole("dialog", { name: "Crop your gift photo" });
      await expect(crop.getByRole("img")).toBeVisible();
      const stage = crop.getByRole("group", {
        name: "Photo crop position",
        exact: true,
      });
      const size = (await stage.boundingBox())!;
      expect(Math.abs(size.width - size.height)).toBeLessThan(1);
      await crop.getByRole("button", { name: "Zoom in", exact: true }).click();
      await stage.press("ArrowRight");
      await expect(
        crop.getByRole("button", { name: "Use this photo", exact: true }),
      ).toBeInViewport();
      expect(
        await crop.evaluate((el) => el.scrollWidth <= el.clientWidth),
      ).toBe(true);
      await page.screenshot({
        path: test.info().outputPath(`crop-${width}.png`),
      });
      await crop
        .getByRole("button", { name: "Use this photo", exact: true })
        .click();
      const preview = page.getByRole("img", {
        name: "Selected gift photo preview",
      });
      await expect(preview).toBeVisible();
      await expect(preview).toHaveJSProperty("naturalWidth", 480);
      await expect(preview).toHaveJSProperty("naturalHeight", 480);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await preview.scrollIntoViewIfNeeded();
      await page.screenshot({
        path: test.info().outputPath(`photo-preview-${width}.png`),
      });
      const spacing = await page
        .locator(".wishlist-details-action")
        .evaluate((el) => ({
          top: parseFloat(getComputedStyle(el).paddingTop),
        }));
      expect(spacing.top).toBeGreaterThanOrEqual(24);
      await expect(page.locator(".private-wishlist-link")).toHaveCSS(
        "border-bottom-width",
        "0px",
      );
      await page
        .getByRole("button", { name: "Remove selected image", exact: true })
        .click();
      await expect(preview).toHaveCount(0);
      await photo.setInputFiles({
        name: "bad.png",
        mimeType: "image/png",
        buffer: Buffer.from("<svg></svg>"),
      });
      await expect(crop.getByRole("alert")).toContainText("JPEG, PNG or WebP");
      await expect(
        crop.getByRole("button", { name: "Use this photo", exact: true }),
      ).toBeDisabled();
      await crop.getByRole("button", { name: "Cancel", exact: true }).click();
      expect(
        await photo.evaluate((el) => (el as HTMLInputElement).files?.length),
      ).toBe(0);
    }
  } finally {
    await fixture.cleanup();
  }
});

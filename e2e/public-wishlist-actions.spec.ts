import { test, expect } from "@playwright/test";
import { wishlistFixture } from "./wishlist-fixture";

test("public visitors see a quiet create action without creator sharing tools", async ({
  page,
}) => {
  const fixture = await wishlistFixture();
  try {
    await fixture.rpc("publish_free_wishlist", {
      credential: fixture.credential,
      expected_revision: (await fixture.owner()).revision,
    });
    await page.goto("/wishlists/" + fixture.slug);
    const create = page.getByRole("link", {
      name: "Create your own wishlist",
      exact: true,
    });
    await expect(create).toHaveAttribute("href", "/wishlists/new");
    await expect(
      page.getByRole("button", { name: "Create a Story image", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Copy link", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Download QR for this wishlist" }),
    ).toHaveCount(0);
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await create.scrollIntoViewIfNeeded();
      await expect(create).toBeVisible();
      if (width === 390 || width === 1440)
        await page.screenshot({
          path: test.info().outputPath(`public-create-${width}.png`),
        });
      const box = await create.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
  } finally {
    await fixture.cleanup();
  }
});

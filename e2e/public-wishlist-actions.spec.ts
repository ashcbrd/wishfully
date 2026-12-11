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
    const info = page.getByRole("button", {
      name: "Before you choose a gift",
      exact: true,
    });
    await info.click();
    const dialog = page.getByRole("dialog", {
      name: "Before you choose a gift",
      exact: true,
    });
    await expect(dialog).toContainText("Gifts aren’t reserved here");
    await expect(dialog).toContainText("This wishlist expires");
    await dialog.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(info).toBeFocused();
    expect(
      await info.evaluate(
        (element) => getComputedStyle(element, "::after").content,
      ),
    ).toBe("none");
    const report = page.getByRole("link", {
      name: "Report this wishlist",
      exact: true,
    });
    await expect(report).toHaveAttribute(
      "href",
      `/wishlists/${fixture.slug}/report`,
    );
    await expect(report).toHaveText("");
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
      const container = await create.locator("..").boundingBox();
      expect(Math.abs(box!.width - container!.width)).toBeLessThan(1);
      const reportBox = await report.boundingBox();
      expect(
        Math.abs(reportBox!.x + reportBox!.width / 2 - width / 2),
      ).toBeLessThan(2);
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

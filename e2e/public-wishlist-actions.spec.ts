import { test, expect } from "@playwright/test";
import { wishlistFixture } from "./wishlist-fixture";

test("public visitors see a quiet create action without creator sharing tools", async ({
  page,
}) => {
  const fixture = await wishlistFixture();
  try {
    await fixture.rpc("edit_free_wishlist", {
      credential: fixture.credential,
      expected_revision: (await fixture.owner()).revision,
      list_title: "A short wishlist",
      list_message: "",
      list_display_name: "W".repeat(40),
    });
    await fixture.rpc("publish_free_wishlist", {
      credential: fixture.credential,
      expected_revision: (await fixture.owner()).revision,
    });
    await page.goto("/wishlists/" + fixture.slug);
    const create = page.locator(
      '.free-wishlist-public a[href^="/wishlists/new?from="]',
    );
    await expect(create).toHaveAttribute(
      "href",
      `/wishlists/new?from=${fixture.slug}`,
    );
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
    for (const width of [320, 390, 768, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const create = page.locator(
        width <= 660
          ? '.free-wishlist-public a[href^="/wishlists/new?from="]'
          : "#public-wishlist-footer-action a",
      );
      const reportLabel = report.getByText("Report wishlist", { exact: true });
      if (width <= 660) await expect(reportLabel).toBeHidden();
      else await expect(reportLabel).toBeVisible();
      await page.evaluate(() => window.scrollTo(0, 0));
      if (width <= 660) await expect(create).not.toBeVisible();
      else await expect(create).toBeVisible();
      await page.evaluate(() => window.scrollTo(0, 12));
      if (width <= 660) {
        await expect(create).not.toBeVisible();
        await page
          .locator("#wishlist-gifts article")
          .last()
          .scrollIntoViewIfNeeded();
      }
      await expect(create).toBeVisible();
      await expect(create).toHaveAttribute(
        "href",
        `/wishlists/new?from=${fixture.slug}`,
      );
      if (width > 660) {
        await expect(create.locator("..")).toHaveCSS("position", "static");
      } else {
        await expect(create.locator("..")).toHaveCSS(
          "transition-duration",
          "0.3s, 0.3s, 0.3s",
        );
      }
      await info.click();
      if (width <= 660) await expect(create).not.toBeVisible();
      await page.getByRole("dialog").press("Escape");
      await page.locator(".app-footer").scrollIntoViewIfNeeded();
      await expect(create).toBeVisible();
      await expect(create.locator("..")).toHaveCSS("opacity", "1");
      if (width === 390 || width === 1440)
        await page.screenshot({
          path: test.info().outputPath(`public-create-${width}.png`),
        });
      const box = await create.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      await expect(create).toHaveCSS("background-color", "rgb(112, 45, 68)");
      await expect(create).toHaveCSS("border-radius", "12px");
      if (width <= 660) {
        expect(box!.width).toBeCloseTo(width - 36, 0);
        await expect(create.locator("..")).toHaveCSS(
          "background-color",
          "rgb(255, 255, 255)",
        );
      } else expect(box!.width).toBeLessThan(300);
      const publicBox = await page
        .locator(".free-wishlist-public")
        .boundingBox();
      const reportBox = await report.boundingBox();
      expect(
        Math.abs(
          reportBox!.x + reportBox!.width - publicBox!.x - publicBox!.width,
        ),
      ).toBeLessThan(2);
      const footerNav = await page.locator(".app-footer nav").boundingBox();
      expect(box!.y).toBeGreaterThanOrEqual(footerNav!.y + footerNav!.height);
      if (width > 800) {
        const brand = (await page
          .locator(".app-footer > div")
          .first()
          .boundingBox())!;
        expect(box!.y).toBeLessThan(brand.y + brand.height);
        expect(box!.y - footerNav!.y - footerNav!.height).toBeLessThanOrEqual(
          13,
        );
      }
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

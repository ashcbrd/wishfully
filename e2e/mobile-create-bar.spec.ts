import { expect, test } from "@playwright/test";

for (const motion of ["no-preference", "reduce"] as const) {
  test(`mobile create bar stays available below the hero with ${motion} motion`, async ({
    page,
    isMobile,
  }) => {
    await page.emulateMedia({ reducedMotion: motion });
    await page.goto("/");
    const bar = page.getByRole("complementary", {
      name: "Start a wishlist",
      includeHidden: true,
    });
    await expect(bar).not.toBeVisible();
    await page.locator("#questions").scrollIntoViewIfNeeded();
    if (!isMobile) {
      await expect(bar).not.toBeVisible();
      return;
    }
    await expect(bar).toBeVisible();
    const create = bar.getByRole("link", {
      name: "Create wishlist",
      exact: true,
    });
    await expect(create).toBeInViewport({ ratio: 1 });
    expect((await create.boundingBox())!.height).toBeGreaterThanOrEqual(48);
    // No activity timeout should remove the action while reading.
    await page.waitForTimeout(3500);
    await expect(bar).toBeVisible();
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    await expect
      .poll(async () => {
        const footerEnd = await page.locator(".site-footer").boundingBox();
        const barBounds = await bar.boundingBox();
        return footerEnd!.y + footerEnd!.height - barBounds!.y;
      })
      .toBeLessThanOrEqual(0);
    await page.locator(".site-footer .back-top").click();
    await expect(bar).not.toBeVisible();
    await page.locator("#questions").scrollIntoViewIfNeeded();
    await expect(bar).toBeVisible();
    await create.click();
    await expect(page).toHaveURL(/\/wishlists\/new$/);
  });
}

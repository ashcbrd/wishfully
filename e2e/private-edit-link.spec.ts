import { test, expect } from "@playwright/test";
import { wishlistFixture } from "./wishlist-fixture";
test("private editing secrets stay out of request URLs and isolated cookies support multiple lists", async ({
  page,
  browser,
}) => {
  const first = await wishlistFixture(),
    second = await wishlistFixture();
  const urls: string[] = [];
  page.on("request", (request) => urls.push(request.url()));
  try {
    const firstId = (await first.owner()).id,
      secondId = (await second.owner()).id;
    await page.goto("/wishlists/open#" + first.token);
    await expect(page).toHaveURL(
      new RegExp("/wishlists/edit/" + firstId + "$"),
    );
    await expect(
      page.getByRole("heading", { name: /^Your gifts 3 \/ 10$/ }),
    ).toBeVisible();
    await page.goto("/wishlists/open#" + second.token);
    await expect(page).toHaveURL(
      new RegExp("/wishlists/edit/" + secondId + "$"),
    );
    await page.goto("/wishlists/edit/" + firstId);
    await expect(
      page.getByRole("heading", { name: /^Your gifts 3 \/ 10$/ }),
    ).toBeVisible();
    const cookies = await page.context().cookies();
    const cookie = cookies.find((c) => c.name.endsWith(firstId));
    expect(cookie).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: "Lax",
    });
    expect(
      urls.some(
        (url) => url.includes(first.token) || url.includes(second.token),
      ),
    ).toBe(false);
    const outsider = await browser.newContext({ ignoreHTTPSErrors: true });
    try {
      const tab = await outsider.newPage();
      await tab.goto(new URL("/wishlists/edit/" + firstId, page.url()).href);
      await expect(
        tab.getByRole("heading", { name: /^Your gifts 3 \/ 10$/ }),
      ).toHaveCount(0);
    } finally {
      await outsider.close();
    }
  } finally {
    await first.cleanup();
    await second.cleanup();
  }
});

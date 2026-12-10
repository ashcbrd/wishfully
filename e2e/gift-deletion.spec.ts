import { test, expect } from "@playwright/test";
import { wishlistFixture } from "./wishlist-fixture";

test("a stale deletion shows recovery without deleting, then current gifts including the last can be removed", async ({
  page,
}) => {
  const fixture = await wishlistFixture();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    await page.goto("/wishlists/edit/" + fixture.token);
    const first = page
      .locator(".free-gift-editor")
      .filter({ has: page.getByRole("heading", { name: "Mug", exact: true }) });
    await first
      .getByRole("button", { name: "Remove gift", exact: true })
      .click();
    const modal = page.getByRole("dialog", {
      name: "Remove Mug?",
      exact: true,
    });
    // Next's documented missing-action response after an old tab crosses a deployment.
    await page.route("**/wishlists/edit/**", async (route) => {
      if (
        route.request().method() === "POST" &&
        route.request().headers()["next-action"]
      ) {
        await route.fulfill({
          status: 404,
          headers: {
            "x-nextjs-action-not-found": "1",
            "content-type": "text/plain",
          },
          body: "Server action not found",
        });
      } else await route.continue();
    });
    await modal
      .getByRole("button", { name: "Remove gift", exact: true })
      .click();
    await expect(modal.getByRole("alert")).toContainText(
      "Wishfully was updated",
    );
    expect((await fixture.owner()).items).toHaveLength(3);
    await page.unroute("**/wishlists/edit/**");
    await modal
      .getByRole("button", { name: "Reload page", exact: true })
      .click();
    await expect(page.locator(".free-gift-editor")).toHaveCount(3);
    for (const [index, name] of ["Mug", "Book", "Headphones"].entries()) {
      const card = page
        .locator(".free-gift-editor")
        .filter({ has: page.getByRole("heading", { name, exact: true }) });
      await card
        .getByRole("button", { name: "Remove gift", exact: true })
        .click();
      const confirm = page.getByRole("dialog", {
        name: `Remove ${name}?`,
        exact: true,
      });
      await confirm
        .getByRole("button", { name: "Remove gift", exact: true })
        .click();
      await expect(page.locator(".free-gift-editor")).toHaveCount(2 - index);
      await expect(confirm).toHaveCount(0);
      await expect(
        page.getByRole("heading", {
          name: "This page could not be loaded",
          exact: true,
        }),
      ).toHaveCount(0);
      expect((await fixture.owner()).items).toHaveLength(2 - index);
    }
    expect(errors).toEqual([]);
  } finally {
    await fixture.cleanup();
  }
});

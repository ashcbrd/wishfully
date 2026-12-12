import { test, expect } from "@playwright/test";
import { wishlistFixture } from "./wishlist-fixture";

test("legacy list preference normalizes to gallery and respects hidden prices", async ({
  page,
}) => {
  const fixture = await wishlistFixture(["Mug", "Book"]);
  try {
    await fixture.rpc("set_free_wishlist_appearance", {
      credential: fixture.credential,
      expected_revision: (await fixture.owner()).revision,
      palette: "wishfully",
      cover_style: "minimal",
      gift_layout: "list",
      display_prices: false,
      display_goals: false,
    });
    await fixture.rpc("publish_free_wishlist", {
      credential: fixture.credential,
      expected_revision: (await fixture.owner()).revision,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/wishlists/" + fixture.slug);
    const cards = page.locator("#wishlist-gifts article");
    const a = (await cards.nth(0).boundingBox())!;
    const b = (await cards.nth(1).boundingBox())!;
    expect(a.y).toBeCloseTo(b.y, 0);
    expect(b.x).toBeGreaterThan(a.x);
    await page
      .getByRole("button", { name: "View details for Mug", exact: true })
      .click();
    const dialog = page.getByRole("dialog", { name: "Mug", exact: true });
    await expect(dialog.locator("article > div").nth(1)).toHaveCSS(
      "border-bottom-width",
      "0px",
    );
    await expect(
      dialog.getByText("No estimated price added.", { exact: true }),
    ).toHaveCount(0);
    await expect(
      dialog.getByText("No extra details added.", { exact: true }),
    ).toBeVisible();
    await dialog
      .getByRole("button", { name: "Close mug", exact: true })
      .click();
    await expect(dialog).toHaveCount(0);
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(
      page.getByRole("button", { name: "List view", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "View details for Mug", exact: true }),
    ).toBeVisible();
  } finally {
    await fixture.cleanup();
  }
});

test("closing mobile gift details returns to the sample page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page
    .getByRole("button", { name: "See a sample wishlist", exact: true })
    .click();
  await expect(page).toHaveURL(/\/wishlists\/sample\/birthday$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .getByRole("button", {
      name: "View details for A travel fund",
      exact: true,
    })
    .click();
  const detail = page.getByRole("dialog", {
    name: "A travel fund",
    exact: true,
  });
  await expect(
    detail.getByText("For my next adventure. Any amount is appreciated.", {
      exact: true,
    }),
  ).toBeVisible();
  await detail.getByText("Example wallet or bank", { exact: true }).click();
  const download = detail.getByRole("link", {
    name: "Download sample QR",
    exact: true,
  });
  await expect(download).toHaveCSS("color", "rgb(255, 255, 255)");
  expect(
    await download.evaluate((e) => getComputedStyle(e).backgroundColor),
  ).not.toBe("rgba(0, 0, 0, 0)");
  await expect(
    detail.getByRole("link", { name: "Download sample QR", exact: true }),
  ).toBeVisible();
  await detail.press("Escape");
  await expect(detail).toHaveCount(0);
  await expect(
    page.getByRole("heading", {
      name: "Sofia’s birthday wishlist",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("button", {
      name: "View details for A travel fund",
      exact: true,
    }),
  ).toBeFocused();
});

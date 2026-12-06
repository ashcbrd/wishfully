import { test, expect } from "@playwright/test";
test.skip(
  process.env.NEXT_PUBLIC_ENABLE_EVENTS === "true",
  "Wishlist launch checks run with event features disabled.",
);
test("the launch homepage offers wishlists and cash gifts without invitation controls", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: "The gifts you’d love. One wishlist to share.",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /invitation|premium|reservation|sign in/i }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "See a sample wishlist", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("heading", { name: "A travel fund", exact: true }),
  ).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: /reserve|attend/i }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Close sample", exact: true }).click();
  await expect(dialog).not.toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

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
  const howItWorks = page.getByRole("link", {
    name: "How it works",
    exact: true,
  });
  if (await howItWorks.isVisible()) await howItWorks.click();
  await expect(page.locator("#how-it-works h3")).toHaveCount(3);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("editorial guides are reachable and personal pages stay out of search", async ({
  page,
  request,
}) => {
  await page.goto("/guides");
  const links = await page
    .locator(".guide-list h2 a")
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href")!));
  expect(links.length).toBe(3);
  for (const path of links) {
    await page.goto(path);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(
      page.getByRole("link", { name: "All wishlist guides", exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.goto("/wishlists/new");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    "noindex, nofollow",
  );
  expect((await request.get("/guides/not-an-article")).status()).toBe(404);
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).not.toMatch(/\/wishlists\/|\/account|\/admin|\/events\//);
  const image = await request.get("/share-image");
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toBe("image/png");
});

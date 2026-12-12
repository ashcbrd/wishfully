import { test, expect } from "@playwright/test";
import sharp from "sharp";
test.skip(
  process.env.NEXT_PUBLIC_ENABLE_EVENTS === "true",
  "Wishlist launch checks run with event features disabled.",
);
test("the launch homepage offers wishlists and cash gifts without invitation controls", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: "Make a wishlist. Help them choose a gift.",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /invitation|premium|reservation/i }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "My wishlists", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Sign in", exact: true }).first(),
  ).toHaveAttribute("href", "/login");
  await page
    .getByRole("button", { name: "See a sample wishlist", exact: true })
    .click();
  await expect(page).toHaveURL(/\/wishlists\/sample\/birthday$/);
  let dialog = page.locator("main");
  await expect(
    dialog.getByRole("heading", {
      name: "Sofia’s birthday wishlist",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    dialog.getByRole("heading", { name: "A travel fund", exact: true }),
  ).toBeVisible();
  await expect(
    dialog.getByRole("button", { name: /reserve|attend/i }),
  ).toHaveCount(0);
  if ((page.viewportSize()?.width ?? 1280) <= 600) {
    await page
      .getByRole("button", {
        name: "View details for A travel fund",
        exact: true,
      })
      .click();
    dialog = page.getByRole("dialog", { name: "A travel fund", exact: true });
  }
  await dialog.getByText("Example wallet or bank", { exact: true }).click();
  await expect(
    dialog.getByAltText("Sample QR code labelled not for payments"),
  ).toBeVisible();
  const downloadPending = page.waitForEvent("download");
  await dialog
    .getByRole("link", { name: "Download sample QR", exact: true })
    .click();
  const download = await downloadPending;
  expect(download.suggestedFilename()).toBe("wishfully-sample-not-payment.png");
  expect((await sharp((await download.path())!).metadata()).format).toBe("png");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await dialog
    .getByRole("button", { name: "Copy sample details", exact: true })
    .click();
  await expect(
    dialog.locator(".sample-cash-gift").getByRole("status"),
  ).toHaveText("Sample details copied. These cannot receive money.");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "SAMPLE ONLY. NOT AN ACCOUNT.",
  );
  await page.goto("/");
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
    expect(await page.locator("main").innerText()).not.toMatch(
      /—|pamasko|ninong|ninang/i,
    );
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

test("the hero preview stays clickable as the next section scrolls into view", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.waitForFunction(() =>
    document
      .querySelector<HTMLElement>(".hero-pin")
      ?.style.getPropertyValue("--stack-start"),
  );
  const handoff = await page
    .locator(".hero-scroll")
    .evaluate(
      (hero) =>
        hero.getBoundingClientRect().top +
        window.scrollY +
        (hero as HTMLElement).offsetHeight -
        hero.querySelector<HTMLElement>(".hero-pin")!.offsetHeight,
    );
  const preview = page.locator(".art-caption button");
  const isUncovered = () =>
    preview.evaluate((button) => {
      const box = button.getBoundingClientRect();
      const next = document
        .querySelector(".ways-section")!
        .getBoundingClientRect();
      return (
        box.bottom + 24 <= next.top &&
        [0.25, 0.5, 0.75].every((x) =>
          [0.25, 0.5, 0.75].every((y) =>
            button.contains(
              document.elementFromPoint(
                box.left + box.width * x,
                box.top + box.height * y,
              ),
            ),
          ),
        )
      );
    });
  for (const offset of [0, 64, 128, 0]) {
    await page.evaluate((y) => window.scrollTo(0, y), handoff + offset);
    await expect.poll(isUncovered).toBe(true);
  }
  await preview.click();
  await expect(page).toHaveURL(/\/wishlists\/sample\/birthday$/);
  await page.goBack();
  await expect.poll(isUncovered).toBe(true);
  await preview.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/wishlists\/sample\/birthday$/);
  await page.goBack();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  // Reload restores the old scroll offset; center the static preview below the header.
  await preview.evaluate((button) =>
    button.scrollIntoView({ block: "center" }),
  );
  await expect.poll(isUncovered).toBe(true);
  await preview.click();
  await expect(page).toHaveURL(/\/wishlists\/sample\/birthday$/);
});

test("navigation and card motion stay usable through the artwork transition", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  if (isMobile) {
    await page.getByRole("button", { name: "Open menu", exact: true }).click();
    await expect(
      page
        .getByRole("navigation", { name: "Mobile navigation" })
        .getByRole("link", { name: "Sign in", exact: true }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("button", { name: "Open menu", exact: true }),
    ).toHaveAttribute("aria-expanded", "false");
  }
  await page.waitForFunction(() =>
    document
      .querySelector<HTMLElement>(".hero-pin")
      ?.style.getPropertyValue("--stack-start"),
  );
  const distance = await page
    .locator(".hero-scroll")
    .evaluate(
      (el) =>
        (el as HTMLElement).offsetHeight -
        el.querySelector<HTMLElement>(".hero-pin")!.offsetHeight,
    );
  for (const progress of [0.5, 0.65, 0.5, 0.8]) {
    await page.evaluate(
      (y) => scrollTo({ top: y, behavior: "instant" }),
      distance * progress,
    );
    await expect
      .poll(() =>
        page
          .locator(".site-header")
          .evaluate((el) =>
            Number(getComputedStyle(el).getPropertyValue("--header-art")),
          ),
      )
      .toBeGreaterThan(0.9);
    await expect(
      page
        .locator(".site-header")
        .getByRole("link", { name: "Create wishlist", exact: true }),
    ).toBeVisible();
  }
  const card = page.locator('[aria-labelledby="wishlist-way-title"]');
  await card.scrollIntoViewIfNeeded();
  await expect(card).toHaveAttribute("data-visible", "true");
  const demo = card.locator('[data-demo="item"]');
  await expect(demo.locator('[data-demo-phase="1"]').first()).toHaveCSS(
    "animation-play-state",
    "running",
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(demo.locator('[data-demo-phase="0"]').first()).toHaveCSS(
    "opacity",
    "1",
  );
  await expect(demo.locator('[data-demo-phase="1"]').first()).toHaveCSS(
    "animation-name",
    "none",
  );
  await card.getByRole("button").click();
  await expect(page).toHaveURL(/\/wishlists\/sample\/christmas$/);
});

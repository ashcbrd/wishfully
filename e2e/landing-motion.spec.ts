import { expect, test, type Locator } from "@playwright/test";

async function phaseTime(phase: Locator) {
  return phase.evaluate((el) => Number(el.getAnimations()[0]?.currentTime));
}

test("sample previews survive reopening before a queued close event", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const preview = page.locator(".art-caption button");
  await preview.evaluate((button) =>
    button.scrollIntoView({ block: "center" }),
  );
  await preview.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  // Closing queues a native event. Reopen in the same task, then allow that
  // event and React's updates to finish before checking the resulting state.
  await page.evaluate(async () => {
    document
      .querySelector<HTMLButtonElement>('[aria-label="Close sample"]')!
      .click();
    document.querySelector<HTMLButtonElement>(".art-caption button")!.click();
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });
  });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(preview).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(dialog).toBeVisible();
  await page.getByRole("button", { name: "Close sample", exact: true }).click();
  await expect(dialog).not.toBeVisible();
});

test("wish demos cycle, suspend offscreen and keep their preview actions usable", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator("[data-loops-ready=true]")).toBeVisible();
  const card = page.locator('[aria-labelledby="wishlist-way-title"]');
  await card.scrollIntoViewIfNeeded();
  const demo = card.locator("[data-demo]");
  const phases = [0, 1, 2].map((index) =>
    demo.locator(`[data-demo-phase="${index}"]`).first(),
  );
  // Observe real elapsed playback through every state and into the next cycle.
  for (const phase of [phases[0], phases[1], phases[2], phases[0]]) {
    await expect(phase).toHaveCSS("opacity", "1", { timeout: 14000 });
  }
  expect(await phaseTime(phases[0])).toBeGreaterThan(11000);
  await expect(
    page.getByRole("button", { name: /^(play|pause) /i, includeHidden: true }),
  ).toHaveCount(0);

  await page.locator("#questions").scrollIntoViewIfNeeded();
  await expect(phases[0]).toHaveCSS("animation-play-state", "paused");
  const offscreen = await phaseTime(phases[0]);
  await page.waitForTimeout(350);
  expect(Math.abs((await phaseTime(phases[0])) - offscreen)).toBeLessThan(35);
  await card.scrollIntoViewIfNeeded();
  await expect(phases[0]).toHaveCSS("animation-play-state", "running");
  await card.getByRole("button").focus();
  await expect(phases[0]).toHaveCSS("animation-play-state", "paused");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();

  if (process.env.NEXT_PUBLIC_ENABLE_EVENTS === "true") {
    const invitation = page.locator('[aria-labelledby="invitation-way-title"]');
    await invitation.scrollIntoViewIfNeeded();
    const envelope = invitation.locator("img");
    await expect(envelope).toHaveCSS("animation-play-state", "running");
    const before = await envelope.evaluate(
      (el) => getComputedStyle(el).transform,
    );
    await expect
      .poll(() => envelope.evaluate((el) => getComputedStyle(el).transform))
      .not.toBe(before);
    for (const kind of ["Invitation only", "With a wishlist"]) {
      await invitation.getByRole("tab", { name: kind, exact: true }).click();
      await expect(
        invitation.getByText("Preview invitation", { exact: true }),
      ).toBeInViewport({ ratio: 0.99 });
      await invitation
        .getByRole("button", { name: "Preview this invitation", exact: true })
        .click();
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await expect(dialog.locator(".wishlist-content")).toHaveCount(
        kind === "With a wishlist" ? 1 : 0,
      );
      await page.keyboard.press("Escape");
      await expect(dialog).not.toBeVisible();
    }
    return;
  }

  const cash = page.locator('[aria-labelledby="cash-way-title"]');
  await cash.scrollIntoViewIfNeeded();
  await page.locator(".site-header .wordmark").focus();
  const qrPhase = cash.locator('[data-demo-phase="2"]').first();
  await expect(qrPhase).toHaveCSS("opacity", "1", { timeout: 14000 });
  const action = cash.getByText("Preview wishlist", { exact: true });
  await expect(action).toBeInViewport({ ratio: 0.99 });
  await cash.getByRole("button").click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("lower sections animate independently and reduced motion leaves readable content", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const selectors = [
    ".joy-heading > img",
    ".step-yellow .step-art > img",
    ".step-pink .step-art > img",
    ".step-wine .step-art > img",
    ".inline-heart img",
    ".fact-art img",
    ".compact-art .art-float",
  ];
  for (const selector of selectors) {
    const target = page.locator(selector).first();
    await target.evaluate((el) =>
      el.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    await expect(target).toHaveCSS("animation-play-state", "running");
    const before = await target.evaluate(
      (el) => getComputedStyle(el).transform,
    );
    await expect
      .poll(() => target.evaluate((el) => getComputedStyle(el).transform))
      .not.toBe(before);
  }
  const question = page.locator(".faq-list details").first();
  await question.locator("summary").click();
  await expect(question.locator("p")).toBeVisible();
  await question.locator("summary").click();
  await expect(question).not.toHaveAttribute("open", "");
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const selector of selectors) {
    await expect(page.locator(selector).first()).toHaveCSS(
      "animation-name",
      "none",
    );
  }
  const gift = page.locator('[data-demo="item"]');
  await gift.scrollIntoViewIfNeeded();
  await expect(gift.locator('[data-demo-phase="0"]').first()).toHaveCSS(
    "opacity",
    "1",
  );
  await expect(gift.locator('[data-demo-phase="1"]').first()).toHaveCSS(
    "opacity",
    "0",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("logos have no background and the homepage mark stays readable over artwork", async ({
  page,
}) => {
  await page.goto("/");
  // Validate optimized image delivery too, not only the visible layout boxes.
  const artwork = page.locator('img[src*="artwork"]');
  expect(await artwork.count()).toBeGreaterThan(0);
  await artwork.evaluateAll(async (images) => {
    const sources = new Set(
      images.map((image) => (image as HTMLImageElement).src),
    );
    await Promise.all(
      Array.from(sources, async (source) => {
        const image = new Image();
        image.src = source;
        await image.decode();
      }),
    );
  });
  const mark = page.locator(".site-header .wordmark");
  const logo = mark.locator("img").first();
  await expect(logo).toHaveAttribute("src", /wishfully-mark-ribbon/);
  await expect
    .poll(() => logo.evaluate((img) => (img as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  await expect(mark).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(page.locator(".site-footer .wordmark")).toHaveCSS(
    "background-color",
    "rgba(0, 0, 0, 0)",
  );
  await page.waitForSelector("[data-loops-ready=true]");
  const distance = await page
    .locator(".hero-scroll")
    .evaluate(
      (el) =>
        (el as HTMLElement).offsetHeight -
        el.querySelector<HTMLElement>(".hero-pin")!.offsetHeight,
    );
  await page.evaluate(
    (y) => scrollTo({ top: y, behavior: "instant" }),
    distance * 0.8,
  );
  const light = mark.locator(".wordmark-art");
  await expect(light).toHaveCSS("clip-path", "inset(0px)");
  await expect(light).toHaveCSS("color", "rgb(255, 248, 239)");
  await expect(light.locator('img[src*="wishfully-logo"]')).toHaveCSS(
    "filter",
    "brightness(0) invert(1)",
  );
  await expect(light.locator('img[src*="wishfully-mark-ribbon"]')).toHaveCSS(
    "filter",
    "none",
  );
  for (const path of ["/wishlists/new", "/login", "/guides"]) {
    await page.goto(path);
    await expect(page.locator(".app-header .wordmark")).toHaveCSS(
      "background-color",
      "rgba(0, 0, 0, 0)",
    );
  }
});

import { test, expect, type Page } from "@playwright/test";
import { wishlistFixture } from "./wishlist-fixture";

const screens = [
  { width: 1440, height: 900 },
  { width: 1280, height: 800 },
  { width: 820, height: 1180 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
  { width: 320, height: 740 },
];
async function noOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
}

test("editor, dialogs, navigation and public lists fit desktop, laptop, tablet and phone widths", async ({
  page,
  isMobile,
}) => {
  test.skip(
    isMobile,
    "The explicit viewport matrix runs once; touch has a separate project.",
  );
  test.setTimeout(120000);
  const fixture = await wishlistFixture();
  try {
    for (const screen of screens) {
      await test.step(`${screen.width} × ${screen.height}`, async () => {
        await page.setViewportSize(screen);
        await page.goto("/wishlists/edit/" + fixture.token);
        await expect(page.locator(".free-gift-editor")).toHaveCount(3);
        await noOverflow(page);
        const menu = page.getByRole("button", {
          name: "Open menu",
          exact: true,
        });
        if (screen.width <= 860) {
          await menu.click();
          await expect(
            page.getByRole("navigation", { name: "Mobile navigation" }),
          ).toBeVisible();
          await noOverflow(page);
          await page.keyboard.press("Escape");
          await expect(menu).toBeFocused();
        } else await expect(menu).not.toBeVisible();
        const sizing = await page
          .locator(".wishlist-photo-price")
          .evaluate((group) => {
            const photo = group
              .querySelector(".wishlist-photo-field")!
              .getBoundingClientRect();
            const price = group
              .querySelector(".wishlist-price-field")!
              .getBoundingClientRect();
            return {
              photoBottom: photo.bottom,
              photoX: photo.x,
              priceY: price.y,
              priceX: price.x,
            };
          });
        if (screen.width > 660)
          expect(sizing.priceX).toBeGreaterThan(sizing.photoX);
        else expect(sizing.priceY).toBeGreaterThanOrEqual(sizing.photoBottom);
        for (const selector of [
          ".private-wishlist-link",
          ".wishlist-account-prompt form",
        ]) {
          const widths = await page.locator(selector).evaluate((el) => ({
            box: el.clientWidth,
            button: el.querySelector("button")!.getBoundingClientRect().width,
          }));
          expect(Math.abs(widths.box - widths.button)).toBeLessThan(2);
        }
        const actions = await page
          .locator(".free-gift-editor")
          .first()
          .evaluate((el) => ({
            row: el.getBoundingClientRect().right,
            actions: el
              .querySelector(".wishlist-row-actions")!
              .getBoundingClientRect().right,
          }));
        expect(Math.abs(actions.row - actions.actions)).toBeLessThan(2);
        for (const selector of [
          ".wishlist-details-action",
          ".wishlist-editor-footer",
        ]) {
          const align = await page.locator(selector).evaluate((el) => ({
            right: el.getBoundingClientRect().right,
            button: el.querySelector("button")!.getBoundingClientRect().right,
          }));
          expect(Math.abs(align.right - align.button)).toBeLessThan(2);
        }
        const mug = page.locator(".free-gift-editor").filter({
          has: page.getByRole("heading", { name: "Mug", exact: true }),
        });
        await mug
          .getByRole("button", { name: "Remove gift", exact: true })
          .click();
        const dialog = page.getByRole("dialog", {
          name: "Remove Mug?",
          exact: true,
        });
        await expect(dialog).toBeVisible();
        const rect = (await dialog.boundingBox())!;
        expect(rect.width).toBeLessThanOrEqual(screen.width - 24);
        expect(rect.height).toBeLessThan(400);
        if (screen.width >= 768) expect(rect.width).toBe(560);
        await dialog
          .getByRole("button", { name: "Cancel", exact: true })
          .click();
        await mug
          .getByRole("button", { name: "Edit gift", exact: true })
          .click();
        const edit = page.getByRole("dialog", {
          name: "Edit Mug",
          exact: true,
        });
        await expect(edit).toBeVisible();
        const editRect = (await edit.boundingBox())!;
        expect(editRect.width).toBeLessThanOrEqual(screen.width - 24);
        expect(editRect.height).toBeLessThanOrEqual(screen.height - 24);
        if (screen.width >= 820) expect(editRect.width).toBe(760);
        expect(
          await edit.evaluate((el) => el.scrollWidth <= el.clientWidth),
        ).toBe(true);
        await page.keyboard.press("Escape");
        await noOverflow(page);
        await page.goto("/wishlists/" + fixture.slug);
        await expect(page.locator(".gift-card")).toHaveCount(3);
        if (screen.width > 600) {
          await page
            .getByRole("button", { name: "List view", exact: true })
            .click();
        } else {
          await expect(
            page.getByRole("button", { name: "List view", exact: true }),
          ).toBeHidden();
          await expect(
            page.getByRole("button", {
              name: "View details for Mug",
              exact: true,
            }),
          ).toBeVisible();
        }
        await expect(page.locator(".gift-card").last()).toHaveCSS(
          "border-bottom-width",
          "0px",
        );
        await noOverflow(page);
      });
    }
  } finally {
    await fixture.cleanup();
  }
});

test("sample uses the public wishlist and hamburger navigation works across widths", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Explicit viewport matrix runs once.");
  test.skip(
    process.env.NEXT_PUBLIC_ENABLE_EVENTS === "true",
    "This entry point belongs to the wishlist launch.",
  );
  test.setTimeout(120000);
  for (const screen of screens) {
    await page.setViewportSize(screen);
    await page.goto("/");
    const menu = page.getByRole("button", { name: "Open menu", exact: true });
    if (screen.width <= 860) {
      await menu.click();
      await expect(menu).not.toBeVisible();
      const nav = page.getByRole("navigation", { name: "Mobile navigation" });
      await expect(nav).toBeVisible();
      await noOverflow(page);
      await page.keyboard.press("Escape");
      await expect(menu).toBeFocused();
      await menu.click();
      await nav.getByRole("link", { name: "FAQs", exact: true }).click();
      await expect(nav).not.toBeVisible();
      await page
        .getByRole("link", { name: "Wishfully home", exact: true })
        .first()
        .click();
    } else await expect(menu).not.toBeVisible();
    await page
      .getByRole("button", { name: "See a sample wishlist", exact: true })
      .click();
    await expect(page).toHaveURL(/\/wishlists\/sample\/birthday$/);
    const sample = page.locator("main");
    let dialog = sample;
    await expect(
      dialog.locator('[data-cover="gifts"][data-layout="gallery"]'),
    ).toBeVisible();
    await expect(dialog.locator(".gift-card")).toHaveCount(3);
    const cup = dialog.getByRole("img", {
      name: "Ceramic coffee cup",
      exact: true,
    });
    await expect(cup).not.toHaveCSS("background-image", "none");
    expect(
      await dialog
        .getByAltText("Wireless headphones", { exact: true })
        .evaluate((img) => {
          const image = img.getBoundingClientRect();
          const photo =
            img.parentElement!.parentElement!.getBoundingClientRect();
          return image.top >= photo.top && image.bottom <= photo.bottom + 1;
        }),
    ).toBe(true);

    // Reproduce the mixed Gallery case: opening the last cash gift must not
    // leave its QR and controls in a narrow right-hand gallery column.
    {
      await page
        .getByRole("button", {
          name: "View details for A travel fund",
          exact: true,
        })
        .click();
      dialog = page.getByRole("dialog", { name: "A travel fund", exact: true });
    }
    await dialog.getByText("Example wallet or bank", { exact: true }).click();
    const cash = dialog.locator(".cash-gift-card");
    await expect(cash.locator(".payment-qr")).toBeVisible();
    const geometry = await cash.evaluate((el) => {
      const card = el.getBoundingClientRect();
      const grid = el.parentElement!.getBoundingClientRect();
      const method = el
        .querySelector(".payment-method")!
        .getBoundingClientRect();
      const qr = el.querySelector(".payment-qr")!.getBoundingClientRect();
      const recipient = el
        .querySelector(".payment-account")!
        .getBoundingClientRect();
      const actions = [...el.querySelectorAll("a[download], button")]
        .filter((action) => action.getBoundingClientRect().height > 0)
        .map((action) => {
          const rect = action.getBoundingClientRect();
          const css = getComputedStyle(action);
          return {
            width: rect.width,
            height: rect.height,
            x: rect.x,
            right: rect.right,
            background: css.backgroundColor,
            radius: css.borderRadius,
          };
        });
      return {
        card: card.width,
        grid: grid.width,
        qr: { x: qr.x, y: qr.y, right: qr.right, bottom: qr.bottom },
        recipient: { x: recipient.x, y: recipient.y },
        method: { width: method.width, x: method.x, right: method.right },
        actions,
      };
    });
    expect(geometry.card).toBeLessThanOrEqual(geometry.grid);
    expect(geometry.qr.x).toBeGreaterThanOrEqual(geometry.method.x);
    expect(geometry.qr.right).toBeLessThanOrEqual(geometry.method.right + 1);
    if (geometry.method.width >= 560) {
      expect(geometry.recipient.x).toBeGreaterThan(geometry.qr.right);
      expect(geometry.recipient.y).toBeLessThan(geometry.qr.bottom);
    } else
      expect(geometry.recipient.y).toBeGreaterThanOrEqual(geometry.qr.bottom);
    const [download, copy] = geometry.actions;
    expect(Math.abs(download.width - copy.width)).toBeLessThan(2);
    expect(Math.abs(download.height - copy.height)).toBeLessThan(2);
    expect(download.height).toBeGreaterThanOrEqual(44);
    expect(download.background).toBe(copy.background);
    expect(download.radius).toBe(copy.radius);
    for (const action of geometry.actions) {
      expect(action.x).toBeGreaterThanOrEqual(geometry.method.x);
      expect(action.right).toBeLessThanOrEqual(geometry.method.right + 1);
    }
    await cash.screenshot({
      path: test.info().outputPath(`sample-cash-${screen.width}.png`),
    });
    await dialog.getByText("Example wallet or bank", { exact: true }).click();
    await dialog.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    dialog = sample;
    if (screen.width <= 600) {
      await noOverflow(page);
      continue;
    }
    await dialog
      .getByRole("button", { name: "List view", exact: true })
      .click();
    await expect(
      dialog.locator('[data-design][data-layout="list"]'),
    ).toBeVisible();
    await dialog
      .getByRole("tab", { name: "Cash gifts (1)", exact: true })
      .click();
    await expect(dialog.locator(".gift-card")).toHaveCount(1);
    await page
      .getByRole("button", {
        name: "View details for A travel fund",
        exact: true,
      })
      .click();
    dialog = page.getByRole("dialog", { name: "A travel fund", exact: true });
    await dialog.getByText("Example wallet or bank", { exact: true }).click();
    await expect(
      dialog.getByAltText("Sample QR code labelled not for payments"),
    ).toBeVisible();
    expect(
      await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
    await dialog.press("Escape");
    await page.getByRole("link", { name: "Back to home", exact: true }).click();
    await expect(page).toHaveURL("/");
    await noOverflow(page);
  }
});

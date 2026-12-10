import { test, expect } from "@playwright/test";
import { wishlistFixture } from "./wishlist-fixture";

test("gift order persists with pointer, keyboard and tap controls and dialogs fit their content", async ({
  page,
  isMobile,
}) => {
  const { token, slug, credential, owner, rpc, cleanup } =
    await wishlistFixture();
  const savedOrder = () =>
    owner().then((value) =>
      value.items.map((gift: { name: string }) => gift.name),
    );
  const waitSaved = async (expected: string[]) => {
    await expect.poll(savedOrder).toEqual(expected);
    await expect(page.locator("[data-gift-order]")).toHaveAttribute(
      "aria-busy",
      "false",
    );
  };
  try {
    await page.goto("/wishlists/edit/" + token);
    const rows = page.locator(".free-gift-editor h3");
    await expect(rows).toHaveText(["Mug", "Book", "Headphones"]);
    const grip = page.getByRole("button", { name: "Reorder Mug", exact: true });
    await grip.scrollIntoViewIfNeeded();
    await grip.focus();
    // Match a physical key press: the sensor attaches after the activation keydown.
    await page.keyboard.press("Space", { delay: 80 });
    await expect(page.locator('[data-dragging="true"]')).toBeVisible();
    await expect(
      page.getByRole("status").filter({ hasText: "Mug, position 1 of 3." }),
    ).toBeAttached();
    await page.keyboard.press("ArrowDown");
    await expect(
      page.getByRole("status").filter({ hasText: "Mug, position 2 of 3." }),
    ).toBeAttached();
    await page.keyboard.press("Space", { delay: 80 });
    await expect(rows).toHaveText(["Book", "Mug", "Headphones"]);
    await expect(
      page.getByRole("status").filter({ hasText: "Gift order saved." }),
    ).toBeVisible();
    await waitSaved(["Book", "Mug", "Headphones"]);
    await grip.scrollIntoViewIfNeeded();
    await expect(grip).toBeEnabled();
    await grip.focus();
    await page.keyboard.press("Space", { delay: 80 });
    await expect(page.locator('[data-dragging="true"]')).toBeVisible();
    await expect(
      page.getByRole("status").filter({ hasText: "Mug, position 2 of 3." }),
    ).toBeAttached();
    await page.keyboard.press("Escape");
    await expect(page.locator('[data-dragging="true"]')).toHaveCount(0);
    await expect(rows).toHaveText(["Book", "Mug", "Headphones"]);
    await grip.click();
    await page
      .getByRole("group", { name: "Move Mug", exact: true })
      .getByRole("button", { name: "Move down", exact: true })
      .click();
    await expect(rows).toHaveText(["Book", "Headphones", "Mug"]);
    await expect(
      page.getByRole("status").filter({ hasText: "Gift order saved." }),
    ).toBeVisible();
    await waitSaved(["Book", "Headphones", "Mug"]);
    const handle = page.getByRole("button", {
      name: "Reorder Mug",
      exact: true,
    });
    await expect(handle).toBeEnabled();
    await page
      .getByRole("button", { name: "Reorder Headphones", exact: true })
      .evaluate((el) =>
        el.scrollIntoView({ block: "center", behavior: "instant" }),
      );
    const start = (await handle.boundingBox())!;
    const end = (await page
      .getByRole("button", { name: "Reorder Book", exact: true })
      .boundingBox())!;
    if (isMobile) {
      const touch = await page.context().newCDPSession(page);
      const point = { x: start.x + 22, y: start.y + 22 };
      await touch.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [point],
      });
      await touch.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ ...point, y: point.y - 10 }],
      });
      await expect(page.locator('[data-dragging="true"]')).toBeVisible();
      for (let step = 1; step <= 12; step++)
        await touch.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [
            { x: point.x, y: point.y + ((end.y + 22 - point.y) * step) / 12 },
          ],
        });
      await expect(
        page.getByRole("status").filter({ hasText: "Mug, position 1 of 3." }),
      ).toBeAttached();
      await touch.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await touch.detach();
    } else {
      await page.mouse.move(start.x + 22, start.y + 22);
      await page.mouse.down();
      await page.mouse.move(start.x + 22, start.y + 12, { steps: 3 });
      await expect(page.locator('[data-dragging="true"]')).toBeVisible();
      await page.mouse.move(end.x + 22, end.y + 22, { steps: 12 });
      await expect(
        page.getByRole("status").filter({ hasText: "Mug, position 1 of 3." }),
      ).toBeAttached();
      await page.mouse.up();
    }
    await expect(rows).toHaveText(["Mug", "Book", "Headphones"]);
    await waitSaved(["Mug", "Book", "Headphones"]);
    const saved = await savedOrder();
    await page.reload();
    await expect(rows).toHaveText(saved);
    const mug = page
      .locator("article.free-gift-editor")
      .filter({ has: page.getByRole("heading", { name: "Mug", exact: true }) });
    await mug.getByRole("button", { name: "Remove gift", exact: true }).click();
    const remove = page.getByRole("dialog", {
      name: "Remove Mug?",
      exact: true,
    });
    await expect(remove).toBeVisible();
    expect((await remove.boundingBox())!.height).toBeLessThan(400);
    if (!isMobile)
      expect((await remove.boundingBox())!.width).toBeGreaterThanOrEqual(550);
    await expect(
      remove.getByRole("button", { name: "Cancel", exact: true }),
    ).toBeFocused();
    await expect(
      remove.getByRole("button", { name: "Remove gift", exact: true }),
    ).toHaveCSS("border-bottom-width", "1px");
    await remove.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(remove).not.toBeVisible();
    await mug.getByRole("button", { name: "Edit gift", exact: true }).click();
    const edit = page.getByRole("dialog", { name: "Edit Mug", exact: true });
    await expect(edit).toBeVisible();
    if (!isMobile)
      expect((await edit.boundingBox())!.width).toBeGreaterThanOrEqual(740);
    await page.keyboard.press("Escape");
    const current = await owner();
    await rpc("set_free_wishlist_appearance", {
      credential,
      expected_revision: current.revision,
      palette: "wishfully",
      cover_style: "minimal",
      gift_layout: "list",
    });
    await page.goto("/wishlists/" + slug);
    await expect(page.locator(".gift-card h3")).toHaveText(saved);
    await expect(page.locator(".gift-card").last()).toHaveCSS(
      "border-bottom-width",
      "0px",
    );
    await expect(page.locator(".gift-card").first()).toHaveCSS(
      "border-bottom-width",
      "1px",
    );
    const latest = await owner();
    for (const gift of latest.items.slice(1))
      await rpc("write_free_wishlist_item", {
        credential,
        expected_revision: (await owner()).revision,
        gift: gift.id,
        patch: {},
        remove_item: true,
      });
    await page.reload();
    await expect(page.locator(".gift-card")).toHaveCount(1);
    await expect(page.locator(".gift-card")).toHaveCSS(
      "border-bottom-width",
      "0px",
    );
  } finally {
    await cleanup();
  }
});

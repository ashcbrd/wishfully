import { test, expect } from "@playwright/test";
import { wishlistCoverIds } from "../src/domain/wishlist-appearance";
import { wishlistFixture } from "./wishlist-fixture";

for (const cover of wishlistCoverIds) {
  test(`four gifts fill ${cover} with equal heights across screen sizes`, async ({
    page,
  }) => {
    const fixture = await wishlistFixture(
      ["Mug", "A book for slow weekends", "Headphones", "Travel bag"],
      cover,
    );
    try {
      const owner = await fixture.owner();
      await fixture.rpc("write_free_wishlist_item", {
        credential: fixture.credential,
        expected_revision: owner.revision,
        gift: owner.items[1].id,
        patch: {
          name: "A book for slow weekends",
          kind: "item",
          quantity: 1,
          variant: "",
          url: "",
          notes: "",
          price: 750,
          description: "Something to read on a quiet afternoon.",
        },
        remove_item: false,
      });
      await fixture.rpc("publish_free_wishlist", {
        credential: fixture.credential,
        expected_revision: (await fixture.owner()).revision,
      });
      await page.goto("/wishlists/" + fixture.slug);
      const cards = page.locator("#wishlist-gifts article");
      await expect(cards).toHaveCount(4);
      await expect(
        cards.getByText("No estimated price added.", { exact: true }),
      ).toHaveCount(3);
      await expect(
        cards.getByText("No extra details added.", { exact: true }),
      ).toHaveCount(3);
      for (const width of [1920, 1440, 1280, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.locator("#wishlist-gifts").scrollIntoViewIfNeeded();
        const grid = page.locator(
          '[data-layout="gallery"][data-gift-count="4"]',
        );
        const available = (await page.locator("#wishlist-gifts").boundingBox())!
          .width;
        const columns = width >= 1440 && available >= 1000 ? 4 : 2;
        await expect
          .poll(async () =>
            grid.evaluate(
              (e) => getComputedStyle(e).gridTemplateColumns.split(" ").length,
            ),
          )
          .toBe(columns);
        const boxes = await cards.evaluateAll((elements) =>
          elements.map((e) => {
            const r = e.getBoundingClientRect();
            return {
              left: r.left,
              top: r.top,
              width: r.width,
              height: r.height,
            };
          }),
        );
        const gridBox = await grid.boundingBox();
        expect(Math.abs(boxes[0].left - gridBox!.x)).toBeLessThan(1);
        const lastInRow = boxes[columns - 1];
        expect(
          Math.abs(
            lastInRow.left + lastInRow.width - gridBox!.x - gridBox!.width,
          ),
        ).toBeLessThan(1);
        for (const box of boxes) {
          expect(Math.abs(box.width - boxes[0].width)).toBeLessThan(1);
          expect(Math.abs(box.height - boxes[0].height)).toBeLessThan(1);
        }
        expect(new Set(boxes.map((box) => Math.round(box.top))).size).toBe(
          4 / columns,
        );
        if (columns === 2) expect(boxes[2].left).toBeCloseTo(boxes[0].left, 0);
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        await page.screenshot({
          path: test.info().outputPath(`four-gifts-${width}.png`),
        });
        if (width <= 600) {
          await expect(
            page.getByRole("group", { name: "Gift layout" }),
          ).toBeHidden();
          const trigger = page.getByRole("button", {
            name: "View details for A book for slow weekends",
            exact: true,
          });
          await trigger.click();
          const dialog = page.getByRole("dialog", {
            name: "A book for slow weekends",
            exact: true,
          });
          await expect(
            dialog.getByText("Something to read on a quiet afternoon.", {
              exact: true,
            }),
          ).toBeVisible();
          await expect(
            dialog.getByText("Around ₱7.50", { exact: true }),
          ).toBeVisible();
          expect(
            await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
          ).toBe(true);
          await dialog.press("Escape");
          await expect(dialog).toHaveCount(0);
          await expect(trigger).toBeFocused();
          continue;
        }
        await page
          .getByRole("button", { name: "List view", exact: true })
          .click();
        const listGrid = page.locator(
          '[data-layout="list"][data-gift-count="4"]',
        );
        await expect(listGrid).toBeVisible();
        const listWidth = (await listGrid.boundingBox())!.width;
        for (const card of await cards.all()) {
          const box = (await card.boundingBox())!;
          expect(Math.abs(box.width - listWidth)).toBeLessThan(1);
        }
        await page.screenshot({
          path: test.info().outputPath(`four-gifts-list-${width}.png`),
        });
        await page
          .getByRole("button", { name: "Gallery view", exact: true })
          .click();
      }
    } finally {
      await fixture.cleanup();
    }
  });
}

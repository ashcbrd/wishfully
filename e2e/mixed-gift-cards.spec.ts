import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { wishlistCoverIds } from "../src/domain/wishlist-appearance";
import { wishlistFixture } from "./wishlist-fixture";

for (const cover of wishlistCoverIds) {
  test(`mixed ${cover} cards share square photos, equal slots and accessible details`, async ({
    page,
  }) => {
    const fixture = await wishlistFixture(["Mug", "Book", "Headphones"], cover);
    try {
      const gift = randomUUID();
      const patch = {
        kind: "cash",
        category: "travel",
        name: "Travel fund",
        price: null,
        quantity: 1,
        variant: "",
        url: "",
        description: "For a future adventure",
        notes: "",
      };
      const write = (category: string) =>
        fixture.rpc("write_free_wishlist_item", {
          credential: fixture.credential,
          expected_revision: 4,
          gift,
          patch: { ...patch, category },
          remove_item: false,
        });
      await expect(write("invalid-category")).rejects.toBeTruthy();
      expect((await fixture.owner()).revision).toBe(4);
      await write("travel");
      expect((await fixture.owner()).items[3].category).toBe("travel");
      await fixture.rpc("publish_free_wishlist", {
        credential: fixture.credential,
        expected_revision: 5,
      });
      await page.goto("/wishlists/" + fixture.slug);
      for (const width of [1920, 1280, 820, 390, 320]) {
        await page.setViewportSize({ width, height: 900 });
        const cards = page.locator("#wishlist-gifts article");
        await expect(cards).toHaveCount(4);
        const boxes = await cards.evaluateAll((nodes) =>
          nodes.map((node) => {
            const card = node.getBoundingClientRect();
            const photo = node.firstElementChild!.getBoundingClientRect();
            return {
              width: card.width,
              height: card.height,
              photoWidth: photo.width,
              photoHeight: photo.height,
            };
          }),
        );
        for (const box of boxes) {
          expect(Math.abs(box.width - boxes[0].width)).toBeLessThan(1);
          expect(Math.abs(box.height - boxes[0].height)).toBeLessThan(1);
          expect(Math.abs(box.photoWidth - box.photoHeight)).toBeLessThan(1);
        }
        const firstColumn = (await cards.first().boundingBox())!.x;
        await page
          .getByRole("tab", { name: "Cash gifts (1)", exact: true })
          .click();
        await expect(cards).toHaveCount(1);
        const filtered = (await cards.first().boundingBox())!;
        expect(filtered.x).toBeCloseTo(firstColumn, 0);
        expect(filtered.width).toBeCloseTo(boxes[3].width, 0);
        expect(filtered.height).toBeCloseTo(boxes[3].height, 0);
        await page
          .getByRole("tab", { name: "Gift ideas (3)", exact: true })
          .click();
        await expect(cards).toHaveCount(3);
        expect((await cards.first().boundingBox())!.width).toBeCloseTo(
          boxes[0].width,
          0,
        );
        await page
          .getByRole("tab", { name: "All wishes (4)", exact: true })
          .click();
        const open = page.getByRole("button", {
          name: "View details for Travel fund",
          exact: true,
        });
        const palette = await cards.last().evaluate((e) => {
          const style = getComputedStyle(e);
          return {
            accent: style.getPropertyValue("--accent"),
            paper: style.getPropertyValue("--wishlist-paper"),
            radius: style.getPropertyValue("--wishlist-card-radius"),
          };
        });
        await open.click();
        const dialog = page.getByRole("dialog", {
          name: "Travel fund",
          exact: true,
        });
        await expect(
          dialog.getByText("Travel fund", { exact: true }).last(),
        ).toBeVisible();
        await expect(
          dialog.getByText("For a future adventure", { exact: true }),
        ).toBeVisible();
        expect(
          await dialog.evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
        ).toBe(true);
        expect(
          await dialog.evaluate((e) =>
            getComputedStyle(e).getPropertyValue("--accent"),
          ),
        ).toBe(palette.accent);
        expect(
          await dialog.evaluate((e) =>
            getComputedStyle(e).getPropertyValue("--wishlist-paper"),
          ),
        ).toBe(palette.paper);
        expect(
          await dialog.evaluate((e) =>
            getComputedStyle(e).getPropertyValue("--wishlist-card-radius"),
          ),
        ).toBe(palette.radius);
        await expect(
          dialog.getByRole("heading", { name: "Travel fund", exact: true }),
        ).toHaveCount(0);
        const detailGeometry = await dialog.locator("article").evaluate((e) => {
          const photo = e.children[0].getBoundingClientRect();
          const body = e.children[1].getBoundingClientRect();
          return {
            photoRight: photo.right,
            photoTop: photo.top,
            photoBottom: photo.bottom,
            bodyLeft: body.left,
            bodyTop: body.top,
          };
        });
        if (width >= 760) {
          expect((await dialog.boundingBox())!.width).toBe(
            Math.min(880, width - 48),
          );
          expect(detailGeometry.bodyLeft).toBeGreaterThan(
            detailGeometry.photoRight,
          );
          expect(
            Math.abs(detailGeometry.bodyTop - detailGeometry.photoTop),
          ).toBeLessThan(1);
        } else {
          expect(detailGeometry.bodyTop).toBeGreaterThanOrEqual(
            detailGeometry.photoBottom,
          );
        }
        await dialog.press("Escape");
        await expect(open).toBeFocused();
        await page
          .getByRole("button", { name: "View details for Mug", exact: true })
          .click();
        const product = page.getByRole("dialog", { name: "Mug", exact: true });
        await expect(product.getByText("Mug", { exact: true })).toHaveCount(1);
        expect((await product.boundingBox())!.width).toBeLessThanOrEqual(680);
        expect(
          await product.evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
        ).toBe(true);
        await product.press("Escape");

        await page.getByRole("heading", { name: "The wishlist 4" }).click();
        await page.screenshot({
          path: test.info().outputPath(`${cover}-${width}.png`),
        });
      }
    } finally {
      await fixture.cleanup();
    }
  });
}

test("cash category is editable and persists through the owner form", async ({
  page,
}) => {
  const fixture = await wishlistFixture([]);
  try {
    await fixture.rpc("write_free_wishlist_item", {
      credential: fixture.credential,
      expected_revision: 1,
      gift: randomUUID(),
      patch: {
        kind: "cash",
        category: "travel",
        name: "My fund",
        price: null,
        quantity: 1,
        variant: "",
        url: "",
        description: "",
        notes: "",
      },
      remove_item: false,
    });
    await page.goto("/wishlists/edit/" + fixture.token);
    await page
      .locator("article")
      .filter({
        has: page.getByRole("heading", { name: "My fund", exact: true }),
      })
      .getByRole("button", { name: "Edit gift", exact: true })
      .click();
    const dialog = page.getByRole("dialog", {
      name: "Edit My fund",
      exact: true,
    });
    const select = dialog.getByRole("combobox", {
      name: "Cash gift category",
      exact: true,
    });
    await expect(select).toContainText("Travel fund");
    await select.click();
    await page
      .getByRole("option", { name: "Donation or charity", exact: true })
      .click();
    await dialog
      .getByRole("button", { name: "Save gift changes", exact: true })
      .click();
    await expect(dialog).toHaveCount(0);
    expect((await fixture.owner()).items[0].category).toBe("donation");
  } finally {
    await fixture.cleanup();
  }
});

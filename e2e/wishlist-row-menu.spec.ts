import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { wishlistFixture } from "./wishlist-fixture";
import { designTestAccount } from "./design-account";

test("wishlist row options stay at top right and deletion keeps its confirmation and focus", async ({
  page,
}) => {
  const fixture = await wishlistFixture();
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
  const account = await designTestAccount(admin);
  try {
    await fixture.rpc("claim_free_wishlist", {
      credential: fixture.credential,
      account_owner: account.id,
    });
    await page.goto("/login");
    await account.signIn(page);
    await page.goto("/wishlists/mine");
    const row = page
      .locator("article")
      .filter({ has: page.getByRole("heading", { name: "Reorder fixture" }) });
    const trigger = row.getByRole("button", {
      name: "Options for Reorder fixture",
      exact: true,
    });
    for (const width of [320, 390, 768, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const box = (await row.boundingBox())!,
        button = (await trigger.boundingBox())!;
      expect(button.x + button.width).toBeCloseTo(box.x + box.width, 0);
      expect(button.y - box.y).toBeLessThan(40);
      await trigger.click();
      await expect(
        row.getByRole("link", { name: "Edit wishlist", exact: true }),
      ).toBeVisible();
      await expect(
        row.getByRole("link", { name: "View wishlist", exact: true }),
      ).toBeVisible();
      await row
        .getByRole("button", { name: "Delete wishlist", exact: true })
        .click();
      const dialog = page.getByRole("dialog", {
        name: "Delete this wishlist?",
        exact: true,
      });
      await expect(dialog.getByLabel("Type DELETE to confirm")).toBeVisible();
      await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(dialog).toHaveCount(0);
      await expect(trigger).toBeFocused();
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      if (width <= 520) {
        const create = page
          .locator("main header")
          .getByRole("link", { name: "Create wishlist", exact: true });
        const cb = (await create.boundingBox())!,
          hb = (await page.locator("main header").boundingBox())!;
        expect(cb.width).toBeCloseTo(hb.width, 0);
      }
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      if (width === 390 || width === 1440)
        await page.screenshot({
          path: test.info().outputPath(`dashboard-${width}.png`),
          fullPage: true,
        });
    }
    await trigger.click();
    await trigger.press("Escape");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await trigger.click();
    await row
      .getByRole("button", { name: "Delete wishlist", exact: true })
      .click();
    const confirmation = page.getByRole("dialog", {
      name: "Delete this wishlist?",
      exact: true,
    });
    await confirmation.getByLabel("Type DELETE to confirm").fill("DELETE");
    await confirmation
      .getByRole("button", { name: "Delete wishlist permanently", exact: true })
      .click();
    await expect(row).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name: "My wishlists", exact: true }),
    ).toBeVisible();
  } finally {
    await fixture.cleanup();
    await account.remove();
  }
});

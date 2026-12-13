import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { wishlistFixture } from "./wishlist-fixture";
import { designTestAccount } from "./design-account";

test("payment QR sign-in preserves and claims the creator's existing wishlist", async ({
  page,
}) => {
  const fixture = await wishlistFixture(["Saved gift"]);
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
  const account = await designTestAccount(admin);
  try {
    await page.goto("/wishlists/edit/" + fixture.token);
    await page
      .locator("#add-gift")
      .getByRole("tab", { name: "A cash gift", exact: true })
      .click();
    await expect(page.locator('input[name="payment_qr"]')).toHaveCount(0);
    await page
      .getByRole("button", { name: "Sign in to add a payment QR", exact: true })
      .click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByText("Your wishlist is ready to save to your account.", {
        exact: false,
      }),
    ).toBeVisible();
    await account.signIn(page);
    await expect(page).toHaveURL(/\/wishlists\/mine\/[a-f0-9-]+/);
    await expect(
      page.getByRole("heading", { name: "Saved gift", exact: true }),
    ).toBeVisible();
    expect((await fixture.owner()).slug).toBe(fixture.slug);
    await page
      .locator("#add-gift")
      .getByRole("tab", { name: "A cash gift", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Upload payment QR", exact: true }),
    ).toBeVisible();
    await page.context().clearCookies();
    await page.reload();
    await expect(page.locator('input[name="payment_qr"]')).toHaveCount(0);
  } finally {
    await fixture.cleanup();
    await account.remove();
  }
});

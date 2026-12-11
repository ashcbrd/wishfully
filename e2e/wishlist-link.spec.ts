import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { wishlistFixture } from "./wishlist-fixture";
import { designTestAccount } from "./design-account";

test("signed-in owners choose a stable custom link without exposing drafts or changing QR codes", async ({
  page,
  request,
  isMobile,
}) => {
  const fixture = await wishlistFixture();
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
  const account = await designTestAccount(admin);
  const slug = "wishes-" + randomUUID().slice(0, 8);
  const wishlist = await fixture.owner();
  try {
    await page.goto("/wishlists/edit/" + fixture.token);
    await expect(
      page.getByLabel("Your link name", { exact: true }),
    ).toHaveCount(0);
    await fixture.rpc("claim_free_wishlist", {
      credential: fixture.credential,
      account_owner: account.id,
    });
    const { error } = await admin
      .from("free_wishlists")
      .update({ published_at: null })
      .eq("id", wishlist.id);
    if (error) throw error;
    await page.goto("/login");
    await account.signIn(page);
    await expect(
      page.getByRole("button", { name: /, account menu$/ }),
    ).toBeVisible();
    await page.goto("/wishlists/mine/" + wishlist.id);
    const input = page.getByLabel("Your link name", { exact: true });
    await input.fill("login");
    await page
      .getByRole("button", { name: "Save custom link", exact: true })
      .click();
    await expect(
      page
        .locator("form")
        .filter({
          has: page.getByRole("button", {
            name: "Save custom link",
            exact: true,
          }),
        })
        .getByRole("alert"),
    ).toContainText("Wishfully page name");
    await input.fill(slug.toUpperCase());
    await page
      .getByRole("button", { name: "Save custom link", exact: true })
      .click();
    const confirmation = page.getByRole("dialog", {
      name: "Keep this custom link?",
      exact: true,
    });
    await expect(confirmation).toContainText(
      "You can choose this link only once.",
    );
    await expect(confirmation).toContainText(slug);
    await confirmation
      .getByRole("button", { name: "Go back", exact: true })
      .click();
    await expect(input).toHaveValue(slug.toUpperCase());
    await page
      .getByRole("button", { name: "Save custom link", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Confirm link", exact: true })
      .click();
    await expect(
      page.getByText("Your custom link is saved.", { exact: false }),
    ).toBeVisible();
    expect((await request.get("/" + slug)).status()).toBe(404);
    await page.reload();
    await expect(
      page.getByLabel("Your link name", { exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByText(/Publish your wishlist to make it live/),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Publish wishlist", exact: true })
      .click();
    await expect(
      page.getByRole("link", { name: "Open public wishlist", exact: true }),
    ).toHaveAttribute("href", "/" + slug);
    if (!isMobile) {
      for (const [width, height] of [
        [1440, 900],
        [1280, 800],
        [820, 1180],
        [768, 1024],
        [390, 844],
        [320, 740],
      ]) {
        await page.setViewportSize({ width: width!, height: height! });
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
      }
    }
    const qrBefore = await (
      await request.get("/api/wishlist-qr/" + fixture.slug)
    ).body();
    await page.goto("/" + slug);
    await expect(
      page.getByRole("heading", { name: "Reorder fixture", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Mug", exact: true }),
    ).toBeVisible();
    // Local origins deliberately omit public canonical/social URLs. Production
    // custom-link metadata is verified with a public HTTPS origin in seo.test.ts.
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    await expect(page.locator('meta[property="og:image"]')).toHaveCount(0);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/,
    );
    expect(
      await (await request.get("/api/wishlist-qr/" + fixture.slug)).body(),
    ).toEqual(qrBefore);
    await page.goto("/wishlists/" + fixture.slug);
    await expect(
      page.getByRole("heading", { name: "Reorder fixture", exact: true }),
    ).toBeVisible();
    await admin
      .from("free_wishlists")
      .update({ expires_at: new Date(Date.now() - 1000).toISOString() })
      .eq("id", wishlist.id)
      .throwOnError();
    expect((await request.get("/" + slug)).status()).toBe(404);
  } finally {
    await fixture.cleanup();
    await account.remove();
    await admin
      .from("free_wishlist_links")
      .delete()
      .eq("slug", slug)
      .throwOnError();
  }
});

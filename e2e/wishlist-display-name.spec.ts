import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";
import { wishlistFixture } from "./wishlist-fixture";
import { designTestAccount } from "./design-account";

test("display names and source links survive creation, edits and account claiming", async ({
  page,
  context,
}) => {
  const source = await wishlistFixture();
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
  const account = await designTestAccount(admin);
  const ip = randomBytes(2);
  await context.setExtraHTTPHeaders({
    "x-forwarded-for": `198.19.${ip[0]}.${ip[1]}`,
  });
  let createdId: string | undefined;
  try {
    await source.rpc("edit_free_wishlist", {
      credential: source.credential,
      expected_revision: (await source.owner()).revision,
      list_title: "Birthday wishes",
      list_message: "",
      list_display_name: "Asther",
    });
    await page.goto(`/wishlists/${source.slug}`);
    await expect(
      page.getByText("Asther’s wishlist", { exact: true }),
    ).toBeVisible();
    await page
      .locator("[data-wishlist-header]")
      .evaluate((e) =>
        scrollTo(0, e.getBoundingClientRect().bottom + scrollY + 2),
      );
    await page
      .getByRole("link", { name: "Create your own wishlist", exact: true })
      .click();
    const back = page.getByRole("link", {
      name: "← Back to Asther’s wishlist",
      exact: true,
    });
    await expect(back).toHaveAttribute("href", `/wishlists/${source.slug}`);
    await page
      .getByLabel("What should people call you? (optional)", { exact: true })
      .fill("Alex");
    await page
      .getByLabel("Wishlist name", { exact: true })
      .fill("My birthday ideas");
    await page
      .getByRole("button", { name: "Continue to gifts", exact: true })
      .click();
    await expect(page).toHaveURL(/\/wishlists\/edit\/[a-f0-9-]{36}#add-gift$/);
    createdId = new URL(page.url()).pathname.split("/").pop()!;
    await expect(back).toBeVisible();
    await page
      .getByRole("button", { name: "Edit name and message", exact: true })
      .click();
    const dialog = page.getByRole("dialog", {
      name: "Wishlist name and message",
      exact: true,
    });
    await expect(
      dialog.getByLabel("What should people call you? (optional)", {
        exact: true,
      }),
    ).toHaveValue("Alex");
    await dialog
      .getByLabel("What should people call you? (optional)", { exact: true })
      .fill("Lex");
    await dialog
      .getByRole("button", { name: "Save wishlist details", exact: true })
      .click();
    await expect(dialog).toHaveCount(0);
    const giftForm = page.locator("#add-gift form");
    await giftForm.getByLabel("Gift name", { exact: true }).fill("A good book");
    await giftForm
      .getByRole("button", { name: "Add gift", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "A good book", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Save to a free account", exact: true })
      .click();
    await expect(page).toHaveURL(/\/login$/);
    await account.signIn(page);
    await expect(page).toHaveURL(new RegExp(`/wishlists/mine/${createdId}$`));
    await expect(back).toBeVisible();
    const { data: saved, error } = await admin
      .from("free_wishlists")
      .select("display_name,source_slug")
      .eq("id", createdId)
      .single();
    if (error) throw error;
    expect(saved).toEqual({ display_name: "Lex", source_slug: source.slug });
    await admin.auth.admin.updateUserById(account.id, {
      user_metadata: { given_name: "Alexandra" },
    });
    await page.goto("/wishlists/new");
    await expect(
      page.getByLabel("What should people call you? (optional)", {
        exact: true,
      }),
    ).toHaveValue("Alexandra");
    await expect(back).toHaveCount(0);
    await source.cleanup();
    await page.goto(`/wishlists/mine/${createdId}`);
    await expect(back).toHaveCount(0);
    await page.goto("/wishlists/new?from=https://example.com");
    await expect(page.getByRole("link", { name: /Back to/ })).toHaveCount(0);
  } finally {
    if (createdId)
      await admin.from("free_wishlists").delete().eq("id", createdId);
    await source.cleanup();
    await account.remove();
  }
});

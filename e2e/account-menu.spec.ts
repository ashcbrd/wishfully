import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { designTestAccount } from "./design-account";

test("profile navigation shows only the avatar, fits all screens and signs out", async ({
  page,
  isMobile,
}) => {
  test.skip(
    isMobile,
    "The desktop project covers the complete responsive matrix",
  );
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
  const account = await designTestAccount(admin);
  try {
    const { error } = await admin.auth.admin.updateUserById(account.id, {
      user_metadata: {
        full_name: "Alexandra Marina Test",
        avatar_url: "https://example.test/untrusted-photo.png",
      },
    });
    if (error) throw error;
    await page.goto("/login");
    await account.signIn(page);
    await expect(
      page.getByRole("button", {
        name: "Alexandra, account menu",
        exact: true,
      }),
    ).toBeVisible();
    for (const path of ["/", "/wishlists/mine"]) {
      await page.goto(path);
      for (const [width, height] of [
        [1440, 900],
        [1280, 800],
        [820, 1180],
        [768, 1024],
        [390, 844],
        [320, 740],
      ]) {
        await page.setViewportSize({ width: width!, height: height! });
        const trigger = page.getByRole("button", {
          name: "Alexandra, account menu",
          exact: true,
        });
        await expect(trigger).toBeVisible();
        await expect(
          page.getByRole("button", { name: "Open menu", exact: true }),
        ).toHaveCount(0);
        await expect(trigger).toHaveText("A");
        await expect(trigger).toHaveCSS("border-radius", "50%");
        await expect(trigger.locator("img")).toHaveCount(0);
        await expect(
          page
            .locator("header")
            .getByRole("link", { name: "Create wishlist", exact: true })
            .filter({ visible: true }),
        ).toHaveCount(0);
        await trigger.click();
        await expect(trigger).toHaveAttribute("aria-expanded", "true");
        await expect(trigger).toHaveCSS(
          "background-color",
          "rgb(248, 244, 245)",
        );
        await expect(trigger).toHaveCSS("color", "rgb(112, 45, 68)");
        const panel = page.locator(
          `#${await trigger.getAttribute("aria-controls")}`,
        );
        await expect(
          panel.getByRole("link", { name: "My wishlists", exact: true }),
        ).toBeVisible();
        await expect(
          panel.getByRole("link", { name: "Account settings", exact: true }),
        ).toBeVisible();
        await expect(
          panel.getByRole("link", { name: "Create wishlist", exact: true }),
        ).toBeVisible();
        if (path === "/")
          await expect(
            panel.getByRole("link", { name: "How it works", exact: true }),
          ).toBeVisible();
        const labelPositions = await panel.evaluate((element) => {
          const left = (selector: string) => {
            const range = document.createRange();
            range.selectNodeContents(element.querySelector(selector)!);
            return range.getBoundingClientRect().left;
          };
          return { link: left("a"), signOut: left("button") };
        });
        expect(
          Math.abs(labelPositions.link - labelPositions.signOut),
        ).toBeLessThan(1);
        const bounds = (await panel.boundingBox())!;
        expect(bounds.x).toBeGreaterThanOrEqual(0);
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(width!);
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        await page.keyboard.press("Escape");
        await expect(trigger).toHaveAttribute("aria-expanded", "false");
        await expect(trigger).toBeFocused();
      }
    }
    await page.goto("/account");
    await expect(
      page.getByRole("heading", { name: "Account and privacy" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", {
        name: /authenticator|Verify this session|Verify setup/i,
      }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Download my account data" }),
    ).toBeVisible();
    await page.goto("/wishlists/mine");
    await page
      .getByRole("button", { name: "Alexandra, account menu", exact: true })
      .click();
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("button", { name: /, account menu$/ }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Open menu", exact: true }),
    ).toBeVisible();
    await page.reload();
    await expect(
      page.getByRole("button", { name: /, account menu$/ }),
    ).toHaveCount(0);
  } finally {
    await account.remove();
  }
});

test("guests can find optional sign in beside wishlist creation", async ({
  page,
}) => {
  for (const path of ["/", "/login", "/wishlists/new"]) {
    await page.goto(path);
    const header = page.locator("header");
    for (const width of [1440, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      if (width < 660)
        await header
          .getByRole("button", { name: "Open menu", exact: true })
          .click();
      const signIn = header
        .getByRole("link", { name: "Sign in", exact: true })
        .filter({ visible: true });
      await expect(signIn).toBeVisible();
      await expect(signIn).toHaveAttribute("href", "/login");
      await expect(
        header.getByRole("link", { name: "My wishlists", exact: true }),
      ).toHaveCount(0);
      await expect(
        header
          .getByRole("link", { name: "Create wishlist", exact: true })
          .filter({ visible: true })
          .first(),
      ).toHaveAttribute("href", "/wishlists/new");
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      if (width < 660)
        await header
          .getByRole("button", { name: "Close menu", exact: true })
          .click();
    }
  }
});

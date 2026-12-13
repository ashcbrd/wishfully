import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { designTestAccount } from "./design-account";

test("personal invites work without a wishlist and show rewards on desktop and phone", async ({
  page,
  context,
}, testInfo) => {
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
  const account = await designTestAccount(admin);
  try {
    await page.goto("/account/invite");
    await expect(page).toHaveURL(/\/login/);
    await account.signIn(page);
    await page.goto("/wishlists/mine");
    await page.getByRole("button", { name: /account menu/ }).click();
    await page
      .getByRole("link", { name: "Invite friends", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Invite friends." }),
    ).toBeVisible();
    await expect(page.getByRole("progressbar")).toHaveAttribute("value", "0");
    await expect(
      page.getByRole("link", {
        name: /^Preview .*Invitation|^Preview Daydream Club|^Preview The Conservatory/,
      }),
    ).toHaveCount(3);
    await page.screenshot({
      path: testInfo.outputPath("invite-progress.png"),
      fullPage: true,
    });
    const link = await page
      .getByLabel("Your personal invite link")
      .inputValue();
    expect(link).toMatch(/\/invite\/[a-f0-9]{36}$/);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.getByRole("button", { name: "Copy link", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(
      /Link copied|Copy this link/,
    );
    await page.reload();
    await expect(page.getByLabel("Your personal invite link")).toHaveValue(
      link,
    );
    await context.clearCookies();
    await page.goto(link);
    await expect(
      page.getByRole("heading", { name: "Your wishes belong here." }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Create your wishlist" }).click();
    await expect(page).toHaveURL(/\/wishlists\/new$/);
    const cookie = (await context.cookies()).find((x) =>
      x.name.endsWith("wishfully_invite"),
    );
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.sameSite).toBe("Lax");
    await page.goto("/invite/invalid");
    await expect(
      page.getByRole("heading", { name: "This invitation is unavailable." }),
    ).toBeVisible();
  } finally {
    await account.remove();
  }
});

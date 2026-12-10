import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { createHash, randomBytes } from "node:crypto";

test("Google is the only login and legacy email/password routes are removed", async ({
  page,
  request,
}) => {
  await page.goto("/login");
  const google = page.getByRole("button", {
    name: "Sign in with Google",
    exact: true,
  });
  await expect(google).toBeVisible();
  if (process.env.ENABLE_GOOGLE_AUTH === "true")
    await expect(google).toBeEnabled();
  else await expect(google).toBeDisabled();
  await expect(
    page.getByRole("button", { name: /email me a code|verify and continue/i }),
  ).toHaveCount(0);
  await expect(page.getByLabel("Email code", { exact: true })).toHaveCount(0);
  await expect(
    page.locator('input[type="email"], input[type="password"]'),
  ).toHaveCount(0);
  await expect(
    page.getByText(
      /existing password|forgot your password|send password reset/i,
    ),
  ).toHaveCount(0);
  for (const path of [
    "/login/code",
    "/auth/reset",
    "/auth/callback?code=obsolete",
  ]) {
    expect((await request.get(path)).status()).toBe(404);
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const graphic = google.locator("img");
  expect(
    await graphic.evaluate((image) => (image as HTMLImageElement).naturalWidth),
  ).toBe(200);
  await google.focus();
  if (process.env.ENABLE_GOOGLE_AUTH === "true")
    await expect(google).toBeFocused();
});

test("a real PKCE start survives provider cancellation without losing the wishlist", async ({
  page,
  context,
  baseURL,
}) => {
  test.skip(
    process.env.ENABLE_GOOGLE_AUTH !== "true",
    "Google UI disabled until provider configuration",
  );
  if (
    process.env.TEST_DATABASE_IS_DISPOSABLE !== "1" ||
    process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:54321"
  )
    throw new Error("Disposable default local backend required");
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
  const token = randomBytes(32).toString("hex");
  const slug = randomBytes(18).toString("hex");
  const ip = randomBytes(2);
  await context.setExtraHTTPHeaders({
    "x-forwarded-for": `198.18.${ip[0]}.${ip[1]}`,
  });
  const canonical = new URL(process.env.APP_ORIGIN ?? baseURL!).origin;
  let id: string | undefined;
  let starts = 0;
  // Simulate only the external provider's refusal. No Google account is contacted.
  await page.route(
    "http://127.0.0.1:54321/auth/v1/authorize?**",
    async (route) => {
      starts += 1;
      const url = new URL(route.request().url());
      expect(url.searchParams.get("provider")).toBe("google");
      expect(url.searchParams.get("redirect_to")).toBe(
        canonical + "/auth/google/callback",
      );
      expect(url.searchParams.get("code_challenge")).toMatch(
        /^[A-Za-z0-9_-]{43}$/,
      );
      expect(url.searchParams.get("code_challenge_method")).toBe("s256");
      expect(url.href).not.toContain(token);
      const attempt = (await context.cookies(baseURL)).find((cookie) =>
        cookie.name.endsWith("wishfully_google"),
      );
      expect(attempt).toBeTruthy();
      expect(attempt?.httpOnly).toBe(true);
      expect(attempt?.sameSite).toBe("Lax");
      if (process.env.PLAYWRIGHT_PRODUCTION === "1")
        expect(attempt?.secure).toBe(true);
      expect(attempt?.value).not.toContain(token);
      await route.fulfill({
        status: 303,
        headers: {
          location:
            baseURL +
            "/auth/google/callback?error=access_denied&error_description=PRIVATE_PROVIDER_DETAIL",
        },
      });
    },
  );
  // The loopback production harness stands in for the canonical HTTPS ingress.
  if (canonical !== new URL(baseURL!).origin)
    await page.route(canonical + "/**", async (route) => {
      const url = new URL(route.request().url());
      expect(url.pathname).toBe("/login");
      await route.fulfill({
        status: 303,
        headers: { location: baseURL + url.pathname + url.search },
      });
    });
  try {
    const created = await admin.rpc("create_free_wishlist", {
      public_slug: slug,
      credential: createHash("sha256").update(token).digest("hex"),
      list_title: "Google sign-in cancellation fixture",
      list_message: "",
    });
    if (created.error) throw created.error;
    id = created.data;
    await page.goto("/wishlists/edit/" + token);
    await page
      .getByRole("button", { name: "Save to a free account", exact: true })
      .click();
    await expect(page).toHaveURL(/\/login$/);
    for (let retry = 0; retry < 2; retry++) {
      const returned = page.waitForResponse(
        (response) =>
          response.url() === baseURL + "/login?error=google_cancelled" &&
          response.request().isNavigationRequest(),
      );
      await page
        .getByRole("button", { name: "Sign in with Google", exact: true })
        .click();
      await returned;
      await expect(page).toHaveURL(/\/login\?error=google_cancelled$/);
      await expect(page.locator("main").getByRole("alert")).toContainText(
        "Google sign-in was canceled",
      );
      await expect(page.locator("body")).not.toContainText(
        "PRIVATE_PROVIDER_DETAIL",
      );
      await expect(
        page.getByText("Your wishlist is ready to save to your account.", {
          exact: false,
        }),
      ).toBeVisible();
      expect(
        (await context.cookies(baseURL)).some((cookie) =>
          cookie.name.endsWith("wishfully_google"),
        ),
      ).toBe(false);
    }
    expect(starts).toBe(2);
    await page
      .getByRole("button", {
        name: "Keep my wishlist without an account",
        exact: true,
      })
      .click();
    await expect(page).toHaveURL(new RegExp("/wishlists/edit/" + token + "$"));
    const saved = await admin
      .from("free_wishlists")
      .select("owner_id,slug")
      .eq("id", id!)
      .single();
    expect(saved.data).toEqual({ owner_id: null, slug });
    const forged = await page.request.get(
      "/auth/google/callback?code=forged&next=https://attacker.test",
      { maxRedirects: 0 },
    );
    expect(forged.status()).toBe(303);
    expect(forged.headers().location).toBe(
      canonical + "/login?error=google_expired",
    );
    await page.goto("/login?error=google_expired");
    await expect(page.locator("main").getByRole("alert")).toContainText(
      "expired",
    );
  } finally {
    if (id) await admin.from("free_wishlists").delete().eq("id", id);
    await admin.from("free_wishlist_tombstones").delete().eq("slug", slug);
  }
});

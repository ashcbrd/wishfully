import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { designTestAccount } from "./design-account";
test("revoked and deleted accounts cannot replay cookies to export private data", async ({
  page,
}) => {
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
  const account = await designTestAccount(admin);
  let removed = false;
  try {
    await page.goto("/login");
    await account.signIn(page);
    const origin = new URL(page.url()).origin;
    const jar = await page.context().cookies(origin);
    const client = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      { cookies: { getAll: () => jar, setAll: () => {} } },
    );
    const { data } = await client.auth.getSession();
    expect(data.session).toBeTruthy();
    const { error } = await admin.auth.admin.signOut(
      data.session!.access_token,
      "global",
    );
    if (error) throw error;
    const denied = await page.request.get("/api/account/export");
    expect(denied.status()).toBe(401);
    await account.remove();
    removed = true;
    await page.context().addCookies(jar);
    expect((await page.request.get("/api/account/export")).status()).toBe(401);
  } finally {
    if (!removed) await account.remove();
  }
});

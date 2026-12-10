import { createServerClient } from "@supabase/ssr";
import type { Page } from "@playwright/test";

/** Fixture provisioning only. Production has no password action or test-auth route. */
export async function accountSession(
  page: Page,
  email: string,
  password: string,
) {
  const origin = new URL(page.url()).origin;
  if (
    process.env.TEST_DATABASE_IS_DISPOSABLE !== "1" ||
    process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:54321" ||
    new URL(origin).hostname !== "127.0.0.1"
  )
    throw new Error("Disposable loopback application and backend required");
  const client = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: async () => page.context().cookies(origin),
        setAll: async (values) => {
          await page.context().addCookies(
            values.map(({ name, value, options }) => ({
              name,
              value,
              url: origin,
              httpOnly: true,
              secure: origin.startsWith("https:"),
              sameSite: "Lax" as const,
              ...(options.maxAge === 0 ? { expires: 1 } : {}),
            })),
          );
        },
      },
    },
  );
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  await page.reload();
  const resume = page.getByRole("button", {
    name: /^(Save wishlist to this account|Continue to your design)$/,
  });
  if (await resume.count()) await resume.click();
  else
    await page.goto(
      process.env.NEXT_PUBLIC_ENABLE_EVENTS === "true"
        ? "/dashboard"
        : "/wishlists/mine",
    );
}

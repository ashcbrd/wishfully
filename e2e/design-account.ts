import type { Page } from "@playwright/test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { randomUUID, randomBytes } from "node:crypto";
export async function designTestAccount(admin: SupabaseClient) {
  if (
    process.env.TEST_DATABASE_IS_DISPOSABLE !== "1" ||
    process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:54321"
  )
    throw new Error("Disposable local backend required");
  const email = `design-${randomUUID()}@example.test`,
    password = randomBytes(24).toString("hex");
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw error;
  return {
    id: data.user.id,
    async signIn(page: Page) {
      const expander = page.getByText("Sign in with an existing password", {
        exact: true,
      });
      if (await expander.isVisible()) await expander.click();
      const form = page.locator("form").filter({
        has: page.getByRole("button", { name: "Sign in", exact: true }),
      });
      await form.getByLabel("Email", { exact: true }).fill(email);
      await form.getByLabel("Password", { exact: true }).fill(password);
      await form.getByRole("button", { name: "Sign in", exact: true }).click();
    },
    async remove() {
      const { error } = await admin.auth.admin.deleteUser(data.user.id);
      if (error) throw error;
    },
  };
}

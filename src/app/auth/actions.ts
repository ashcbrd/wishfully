"use server";
import { db } from "@/lib/supabase";
import { origin } from "@/server/config";
import { attempt, field } from "@/server/result";
import { limit } from "@/server/service";
import { authEmail, newPassword } from "@/domain/auth";
import type { Result } from "../forms";
export async function requestReset(_: Result, f: FormData) {
  return attempt(async () => {
    const email = authEmail.safeParse(field(f, "email"));
    if (!email.success) return { error: "Enter a valid email address." };
    await limit("auth-password-reset", 5);
    const c = await db();
    const { error } = await c.auth.resetPasswordForEmail(email.data, {
      redirectTo: origin() + "/auth/callback?next=/auth/reset",
    });
    if (error)
      return {
        error: "Unable to request a reset right now. Please try again later.",
      };
    return { success: "If this account exists, a reset link will be sent." };
  });
}
export async function changePassword(_: Result, f: FormData) {
  return attempt(async () => {
    const password = newPassword.safeParse(field(f, "password"));
    if (!password.success)
      return { error: "Use a password between 12 and 1,024 characters." };
    await limit("auth-password-change", 10);
    const c = await db();
    const { data } = await c.auth.getUser();
    if (!data.user) return { error: "Open a valid recovery link first." };
    const { error } = await c.auth.updateUser({ password: password.data });
    if (error) throw error;
    await c.auth.signOut({ scope: "global" });
    return { success: "Password changed. Sign in again." };
  });
}

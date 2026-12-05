"use server";
import { db } from "@/lib/supabase";
import { origin } from "@/server/config";
import { attempt, field } from "@/server/result";
import type { Result } from "../forms";
export async function requestReset(_: Result, f: FormData) {
  return attempt(async () => {
    const c = await db();
    const { error } = await c.auth.resetPasswordForEmail(field(f, "email"), {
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
    const c = await db();
    const { data } = await c.auth.getUser();
    if (!data.user) return { error: "Open a valid recovery link first." };
    const password = field(f, "password");
    if (password.length < 12) return { error: "Use at least 12 characters." };
    const { error } = await c.auth.updateUser({ password });
    if (error) throw error;
    await c.auth.signOut({ scope: "global" });
    return { success: "Password changed. Sign in again." };
  });
}

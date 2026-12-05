import "server-only";
import { host } from "@/lib/supabase";
export async function admin() {
  const auth = await host();
  if (
    !(process.env.ADMIN_USER_IDS ?? "")
      .split(",")
      .map((v) => v.trim())
      .includes(auth.user.id)
  )
    throw new Error("Forbidden");
  if (process.env.NODE_ENV === "production") {
    const { data, error } =
      await auth.client.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error || data?.currentLevel !== "aal2")
      throw new Error("Administrator MFA required");
  }
  return auth;
}

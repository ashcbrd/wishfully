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
  return auth;
}

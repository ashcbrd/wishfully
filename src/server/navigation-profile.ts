import "server-only";
import { configured, db } from "@/lib/supabase";
import { navigationProfile } from "@/domain/profile";

export async function readNavigationProfile() {
  if (!configured()) return null;
  const client = await db();
  const { data, error } = await client.auth.getUser();
  return error || !data.user
    ? null
    : navigationProfile(data.user.user_metadata);
}

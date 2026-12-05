import "server-only";
import { createClient } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { required } from "./config";
import { digest } from "./credentials";
export function service() {
  return createClient(
    required("NEXT_PUBLIC_SUPABASE_URL"),
    required("SUPABASE_SERVICE_ROLE_KEY"),
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
export async function limit(action: string, maximum = 30, seconds = 3600) {
  const h = await headers();
  const ip =
    process.env.TRUST_PROXY === "true"
      ? (h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown")
      : "local";
  const { data, error } = await service().rpc("consume_limit", {
    bucket: digest(action + ":" + ip),
    maximum,
    seconds,
  });
  if (error || !data)
    throw new Error("Rate limit reached. Please try again later.");
}

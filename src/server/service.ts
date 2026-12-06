import "server-only";
import { createClient } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { required } from "./config";
import { digest } from "./credentials";
import { ActionError } from "./result";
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
  return consumeLimit(action + ":" + ip, maximum, seconds);
}
export async function consumeLimit(
  bucket: string,
  maximum: number,
  seconds: number,
) {
  const { data, error } = await service().rpc("consume_limit", {
    bucket: digest(bucket),
    maximum,
    seconds,
  });
  if (error) throw error;
  if (!data)
    throw new ActionError(
      "You’ve made several requests in a short time. Please wait before trying again.",
    );
}

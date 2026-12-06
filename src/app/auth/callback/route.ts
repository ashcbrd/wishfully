import { eventsEnabled } from "@/domain/launch";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/supabase";
import { origin } from "@/server/config";
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = request.nextUrl.searchParams.get("next");
  const target =
    next === "/auth/reset" ? next : eventsEnabled ? "/dashboard" : "/account";
  if (code) {
    const c = await db();
    const { error } = await c.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(origin() + target);
  }
  return NextResponse.redirect(origin() + "/login?error=confirmation");
}

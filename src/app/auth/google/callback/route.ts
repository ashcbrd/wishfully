import { NextRequest, NextResponse } from "next/server";
import { origin } from "@/server/config";
import { completeGoogleSignIn } from "@/server/google-auth";

export async function GET(request: NextRequest) {
  let destination = "/login?error=google_failed";
  try {
    destination = await completeGoogleSignIn(request.nextUrl.searchParams);
  } catch {
    /* Do not expose provider errors, auth codes or credentials. */
  }
  return NextResponse.redirect(origin() + destination, {
    status: 303,
    headers: {
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}

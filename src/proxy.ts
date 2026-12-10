import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { eventsEnabled, isEventPath } from "@/domain/launch";
import { origin } from "@/server/config";
import { mediaConfiguration } from "@/server/media-store";
export async function proxy(request: NextRequest) {
  const legacyHost = process.env.LEGACY_APP_HOST?.toLowerCase();
  if (
    process.env.NODE_ENV === "production" &&
    legacyHost &&
    request.headers.get("host")?.toLowerCase() === legacyHost
  ) {
    const destination = new URL(origin());
    if (destination.host !== legacyHost) {
      const headers = {
        "Cache-Control": "private, no-store",
        "Referrer-Policy": "no-referrer",
        "X-Robots-Tag": "noindex",
      };
      // Start authentication on the canonical host so its cookies survive the
      // callback. Never replay an old form submission across origins.
      if (request.method !== "GET" && request.method !== "HEAD")
        return new NextResponse(
          "This address has changed. Reload the page and try again.",
          {
            status: 421,
            headers: {
              ...headers,
              "Content-Type": "text/plain; charset=utf-8",
            },
          },
        );
      destination.pathname = request.nextUrl.pathname;
      destination.search = request.nextUrl.search;
      return NextResponse.redirect(destination, { status: 307, headers });
    }
  }
  if (!eventsEnabled && isEventPath(request.nextUrl.pathname)) {
    return new NextResponse("This page is not available.", {
      status: 404,
      headers: {
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex",
        "Content-Type": "text/plain; charset=utf-8",
      },
    });
  }
  // Only this build-time brand image is public and identical for every visitor.
  // Do not refresh sessions or override its cache policy with private/no-store.
  // Personal wishlist previews still pass through the normal private path.
  if (
    request.nextUrl.pathname === "/share-image" &&
    (request.method === "GET" || request.method === "HEAD")
  ) {
    return NextResponse.next({
      headers: { "Cache-Control": "public, max-age=86400" },
    });
  }
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const dev = process.env.NODE_ENV === "development";
  const media = mediaConfiguration(process.env);
  const mediaOrigin = media.provider === "r2" ? " " + media.origin : "";
  const csp = `default-src 'self'; script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:${mediaOrigin}; font-src 'self'; connect-src 'self'${mediaOrigin}${dev ? " ws:" : ""}; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`;
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", csp);
  headers.set("x-nonce", nonce);
  let response = NextResponse.next({ request: { headers } });
  if (
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
    const client = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      {
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll: (values) => {
            values.forEach((v) => request.cookies.set(v.name, v.value));
            headers.set("cookie", request.cookies.toString());
            response = NextResponse.next({ request: { headers } });
            values.forEach((v) =>
              response.cookies.set(v.name, v.value, {
                ...v.options,
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
                path: "/",
              }),
            );
          },
        },
      },
    );
    await client.auth.getUser();
  }
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

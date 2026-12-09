import { renderHomepageShareImage } from "@/server/social-preview";

// Generic brand image, rendered at build time without wishlist data.
export const dynamic = "force-static";
export const runtime = "nodejs";

export async function GET() {
  return new Response(await renderHomepageShareImage(), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=86400",
    },
  });
}

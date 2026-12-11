import { readFreeWishlist } from "@/server/free-wishlists";
import { renderWishlistShareImage } from "@/server/wishlist-share-image";
import { limit } from "@/server/service";
import { ActionError } from "@/server/result";

import { workCapacity } from "@/server/work-capacity";
const imageCapacity = workCapacity(2);

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, noarchive",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  if (!/^[a-f0-9]{36}$/.test(slug))
    return new Response("Wishlist unavailable", { status: 404, headers });
  try {
    await limit("wishlist-share-image", 120, 60);
    // The same public read enforces expiry, deletion and moderation for every image request.
    const wishlist = await readFreeWishlist(slug);
    if (!wishlist)
      return new Response("Wishlist unavailable", { status: 404, headers });
    const png = await imageCapacity(() =>
      renderWishlistShareImage({
        title: wishlist.title,
        theme: wishlist.theme,
      }),
    );
    return new Response(png, {
      headers: { ...headers, "Content-Type": "image/png" },
    });
  } catch (error) {
    return new Response("Wishlist preview unavailable", {
      status: error instanceof ActionError ? 429 : 503,
      headers: {
        ...headers,
        "Retry-After": error instanceof ActionError ? "60" : "30",
      },
    });
  }
}

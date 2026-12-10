import "server-only";
import type { PublicWishlist } from "@/domain/free-wishlist";
import { wishlistPublicPath } from "@/domain/wishlist-link";
import { pageMetadata } from "./seo";

export function publicWishlistMetadata(wishlist: PublicWishlist | null) {
  return pageMetadata({
    title: wishlist
      ? `${wishlist.title} | Wishfully`
      : "Wishlist unavailable | Wishfully",
    description:
      "Looking for a gift idea? Open this wishlist to see what they’d love, including any cash gifts they’ve added. No account needed.",
    ...(wishlist
      ? {
          path: wishlistPublicPath(wishlist),
          wishlistPreview: {
            title: wishlist.title,
            theme: wishlist.theme,
            slug: wishlist.slug,
          },
        }
      : {}),
  });
}

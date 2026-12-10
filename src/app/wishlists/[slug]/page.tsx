import { readFreeWishlist } from "@/server/free-wishlists";
import { WishlistUnavailable } from "@/components/free-wishlist/unavailable";
import { PublicWishlistPage } from "@/components/free-wishlist/public-wishlist-page";
import { publicWishlistMetadata } from "@/server/public-wishlist-metadata";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  return publicWishlistMetadata(await readFreeWishlist((await params).slug));
}
export default async function FreeWishlist({ params }: Props) {
  const wishlist = await readFreeWishlist((await params).slug);
  return wishlist ? (
    <PublicWishlistPage wishlist={wishlist} />
  ) : (
    <WishlistUnavailable />
  );
}

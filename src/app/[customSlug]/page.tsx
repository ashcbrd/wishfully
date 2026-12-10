import { notFound } from "next/navigation";
import { readCustomWishlist } from "@/server/free-wishlists";
import { PublicWishlistPage } from "@/components/free-wishlist/public-wishlist-page";
import { publicWishlistMetadata } from "@/server/public-wishlist-metadata";

type Props = { params: Promise<{ customSlug: string }> };
export async function generateMetadata({ params }: Props) {
  return publicWishlistMetadata(
    await readCustomWishlist((await params).customSlug),
  );
}
export default async function CustomWishlist({ params }: Props) {
  const wishlist = await readCustomWishlist((await params).customSlug);
  if (!wishlist) notFound();
  return <PublicWishlistPage wishlist={wishlist} />;
}

import { ownedFreeWishlist } from "@/server/free-wishlists";
import { WishlistEditor } from "@/components/free-wishlist/editor";
import { WishlistUnavailable } from "@/components/free-wishlist/unavailable";
import { redirect } from "next/navigation";
export const metadata = {
  title: "Edit your wishlist | Wishfully",
  description:
    "Your private wishlist editor. Keep this editing link to yourself.",
  robots: { index: false, follow: false },
};
export default async function EditFreeWishlist({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const wishlist = await ownedFreeWishlist(token);
  if (wishlist?.account_linked) redirect("/wishlists/mine/" + wishlist.id);
  return wishlist ? (
    <WishlistEditor wishlist={wishlist} access={{ token }} />
  ) : (
    <WishlistUnavailable editing />
  );
}

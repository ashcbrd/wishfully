import { redirect } from "next/navigation";
import { db } from "@/lib/supabase";
import { editableWishlist } from "@/server/free-wishlists";
import { WishlistEditor } from "@/components/free-wishlist/editor";
import { WishlistUnavailable } from "@/components/free-wishlist/unavailable";
import { ActionError } from "@/server/result";
export const metadata = {
  title: "Edit your wishlist | Wishfully",
  robots: { index: false, follow: false },
};
export default async function AccountWishlist({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const client = await db();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) redirect("/login");
  const { id } = await params;
  let editable;
  try {
    editable = await editableWishlist({ id });
  } catch (error) {
    if (!(error instanceof ActionError)) throw error;
  }
  return editable ? (
    <WishlistEditor access={{ id }} wishlist={editable.wishlist} />
  ) : (
    <WishlistUnavailable editing />
  );
}

import { ownedFreeWishlist } from "@/server/free-wishlists";
import { WishlistEditor } from "@/components/free-wishlist/editor";
import { WishlistUnavailable } from "@/components/free-wishlist/unavailable";
import { editorCredential } from "@/server/free-wishlist-browser";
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
  const { token: key } = await params;
  const legacy = /^[a-f0-9]{64}$/.test(key);
  const token = legacy ? key : await editorCredential(key);
  const candidate = token ? await ownedFreeWishlist(token) : null;
  const wishlist =
    candidate && (legacy || candidate.id === key) ? candidate : null;
  if (wishlist?.account_linked) redirect("/wishlists/mine/" + wishlist.id);
  return wishlist && token ? (
    <WishlistEditor
      wishlist={wishlist}
      access={{ token, ...(legacy ? {} : { editorId: wishlist.id }) }}
    />
  ) : (
    <WishlistUnavailable editing />
  );
}

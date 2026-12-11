import Link from "next/link";
import { readFreeWishlist } from "@/server/free-wishlists";
export async function WishlistReturnLink({ slug }: { slug?: string | null }) {
  const source = slug ? await readFreeWishlist(slug) : null;
  if (!source) return null;
  return (
    <p>
      <Link href={"/wishlists/" + source.slug}>
        ← Back to{" "}
        {source.display_name
          ? `${source.display_name}’s wishlist`
          : source.title}
      </Link>
    </p>
  );
}

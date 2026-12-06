import { BrandSymbol } from "../icons/brand-symbol";
import Link from "next/link";
export function WishlistUnavailable({
  editing = false,
}: {
  editing?: boolean;
}) {
  return (
    <div className="empty-state">
      <span className="page-symbol">
        <BrandSymbol name="gift" />
      </span>
      <h1>
        {editing
          ? "This editing link is unavailable."
          : "This wishlist is unavailable."}
      </h1>
      <p>
        {editing
          ? "Check your private editing link, or sign in to the account you saved this list to. Expired or deleted wishlists cannot be restored."
          : "The link may be incomplete, or the wishlist may have expired or been removed. Ask the person who shared it for the full link."}
      </p>
      {editing && (
        <p>
          <Link href="/wishlists/mine">Open my saved wishlists</Link>
        </p>
      )}
      <Link className="button-link" href="/wishlists/new">
        Create a free wishlist
      </Link>
    </div>
  );
}

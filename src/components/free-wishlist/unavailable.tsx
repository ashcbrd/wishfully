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
        The link may be incomplete, or the wishlist may have expired or been
        removed.
      </p>
      <Link className="button-link" href="/wishlists/new">
        Create a free wishlist
      </Link>
    </div>
  );
}

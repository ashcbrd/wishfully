import Link from "next/link";
import type { PublicWishlist } from "@/domain/free-wishlist";
import { wishlistDate } from "@/server/free-wishlists";
import { WishlistPresentation } from "./presentation";
import styles from "./public-page.module.css";
import { wishlistThemeStyle } from "./wishlist-theme";

export function PublicWishlistPage({ wishlist }: { wishlist: PublicWishlist }) {
  const slug = wishlist.slug;
  return (
    <div
      className={`free-wishlist-public ${styles.page}`}
      data-theme={wishlist.theme}
      data-cover={wishlist.cover}
      style={wishlistThemeStyle(wishlist.theme)}
    >
      <WishlistPresentation wishlist={wishlist} />
      <details className={styles.note}>
        <summary>Before you choose a gift</summary>
        <p>
          Check the store for the latest price and availability. Gifts aren’t
          reserved here, so someone else may choose the same one. To send cash,
          use your own payment app. Wishfully doesn’t collect money or track
          transfers.
        </p>
        <p>This wishlist expires {wishlistDate(wishlist.expires_at)}.</p>
      </details>
      <div className={styles.createOwn}>
        <Link href="/wishlists/new" className={styles.createButton}>
          Create your own wishlist
        </Link>
      </div>
      <p className="subtle">
        <Link href={"/wishlists/" + slug + "/report"}>
          Report this wishlist
        </Link>
      </p>
    </div>
  );
}

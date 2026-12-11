import Link from "next/link";
import { Icon } from "@/components/icons/icon";
import { WishlistActionDialog } from "./action-dialog";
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
      <div className={styles.note}>
        <WishlistActionDialog
          label="Before you choose a gift"
          title="Before you choose a gift"
          icon="info"
          tooltip={null}
        >
          <p>
            Check the store for the latest price and availability. Gifts aren’t
            reserved here, so someone else may choose the same one. To send
            cash, use your own payment app. Wishfully doesn’t collect money or
            track transfers.
          </p>
          <p>This wishlist expires {wishlistDate(wishlist.expires_at)}.</p>
        </WishlistActionDialog>
        <span>Before you choose a gift</span>
      </div>
      <div className={styles.createOwn}>
        <Link href="/wishlists/new" className={styles.createButton}>
          Create your own wishlist
        </Link>
      </div>
      <div className={styles.report}>
        <Link
          href={"/wishlists/" + slug + "/report"}
          aria-label="Report this wishlist"
          data-tooltip="Report this wishlist"
          className="wishlist-icon-action"
        >
          <Icon name="report" />
        </Link>
      </div>
    </div>
  );
}

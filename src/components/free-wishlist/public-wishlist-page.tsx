import Link from "next/link";
import { Icon } from "@/components/icons/icon";
import { PublicCreateBar } from "./public-create-bar";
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
      <div className={styles.utilities}>
        <div className={styles.note}>
          <WishlistActionDialog
            label="Before you choose a gift"
            title="Before you choose a gift"
            icon="info"
            tooltip={null}
          >
            <p>
              Check the store for the latest price and availability. Gifts
              aren’t reserved here, so someone else may choose the same one.
              Cash gifts currently go directly to the recipient using the
              payment details they share.
            </p>
            <p>This wishlist expires {wishlistDate(wishlist.expires_at)}.</p>
          </WishlistActionDialog>
          <span>Before you choose a gift</span>
        </div>
        <div className={styles.report}>
          <Link
            href={"/wishlists/" + slug + "/report"}
            aria-label="Report this wishlist"
          >
            <span className={styles.reportIcon} aria-hidden="true">
              <Icon name="report" />
            </span>
            <span className={styles.reportLabel}>Report wishlist</span>
          </Link>
        </div>
      </div>
      <PublicCreateBar slug={slug} />
    </div>
  );
}

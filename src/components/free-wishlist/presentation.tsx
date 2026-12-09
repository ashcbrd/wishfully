import Image from "next/image";
import { brandArtwork } from "@/components/brand-artwork";
import type { PublicWishlist } from "@/domain/free-wishlist";
import { WishlistCollection } from "./collection";
import { wishlistThemeStyle } from "./wishlist-theme";
import styles from "./presentation.module.css";

export type WishlistPresentationData = Pick<
  PublicWishlist,
  | "title"
  | "message"
  | "items"
  | "theme"
  | "cover"
  | "layout"
  | "show_prices"
  | "show_goals"
>;

/** The editor preview and public link render this exact presentation. */
export function WishlistPresentation({
  wishlist,
  preview = false,
}: {
  wishlist: WishlistPresentationData;
  preview?: boolean;
}) {
  const Heading = preview ? "h2" : "h1";
  return (
    <div
      className={styles.surface}
      style={wishlistThemeStyle(wishlist.theme)}
      data-cover={wishlist.cover}
      data-layout={wishlist.layout}
    >
      <header className={styles.cover} data-style={wishlist.cover}>
        <div className={styles.words}>
          <p className={styles.eyebrow}>A FEW THINGS I’D LOVE</p>
          <Heading className={styles.title}>{wishlist.title}</Heading>
          {wishlist.message &&
            (wishlist.message.length > 220 ? (
              <details className={styles.longNote}>
                <summary>A note for you</summary>
                <p>{wishlist.message}</p>
              </details>
            ) : (
              <p className={styles.message}>{wishlist.message}</p>
            ))}
        </div>
        {wishlist.cover !== "minimal" && (
          <div
            className={styles.art}

            aria-hidden="true"
          >
            <Image
              src={brandArtwork[wishlist.cover === "hearts" ? "heart" : "gift"]}
              alt=""
              className={styles.illustration}
              width={400}
              height={400}
              sizes="(max-width: 600px) 200px, 360px"
              priority={!preview}
            />
          </div>
        )}
      </header>
      <WishlistCollection
        items={wishlist.items}
        layout={wishlist.layout}
        showPrices={wishlist.show_prices}
        showGoals={wishlist.show_goals}
        preview={preview}
      />
    </div>
  );
}

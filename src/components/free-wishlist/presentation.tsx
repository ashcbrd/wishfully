import { christmasAvailable, isSpecialDesign } from "@/domain/special-designs";
import { ChristmasEffects } from "./christmas-effects";
import Image from "next/image";
import { brandArtwork } from "@/components/brand-artwork";
import { Icon } from "@/components/icons/icon";
import type { PublicWishlist } from "@/domain/free-wishlist";
import { textLength } from "@/domain/text-limits";
import { WishlistCollection, type SampleGiftContent } from "./collection";
import { wishlistDesigns } from "./designs";
import { wishlistThemeStyle } from "./wishlist-theme";
import styles from "./presentation.module.css";

export type WishlistPresentationData = Pick<
  PublicWishlist,
  | "display_name"
  | "title"
  | "message"
  | "items"
  | "theme"
  | "cover"
  | "show_prices"
  | "show_goals"
>;

/** The editor preview and public link render this exact presentation. */
export function WishlistPresentation({
  wishlist,
  preview = false,
  sampleContent,
  headingId,
}: {
  wishlist: WishlistPresentationData;
  preview?: boolean;
  sampleContent?: SampleGiftContent;
  headingId?: string;
}) {
  if (wishlist.cover === "christmas" && !christmasAvailable())
    wishlist = { ...wishlist, cover: "minimal" };
  const Heading = preview ? "h2" : "h1";
  const design = wishlistDesigns[wishlist.cover];
  const titleLength = textLength(wishlist.title);
  const giftTarget = preview ? "appearance-gifts" : "wishlist-gifts";
  return (
    <div
      className={styles.surface}
      style={wishlistThemeStyle(wishlist.theme, wishlist.cover)}
      data-cover={wishlist.cover}
      data-illustrated={isSpecialDesign(wishlist.cover)}
    >
      <div className={styles.canvas}>
        <header
          className={styles.cover}
          data-wishlist-header={!preview ? "true" : undefined}
        >
          <div className={styles.words}>
            <p className={styles.eyebrow}>
              {wishlist.display_name
                ? `${wishlist.display_name}’s wishlist`
                : "A FEW THINGS I’D LOVE"}
            </p>
            <Heading
              id={headingId}
              className={styles.title}
              data-length={
                titleLength > 65
                  ? "long"
                  : titleLength > 38
                    ? "medium"
                    : "short"
              }
            >
              {wishlist.title}
            </Heading>
            {wishlist.message &&
              (wishlist.message.length > 220 ? (
                <details className={styles.longNote}>
                  <summary>A note for you</summary>
                  <p>{wishlist.message}</p>
                </details>
              ) : (
                <p className={styles.message}>{wishlist.message}</p>
              ))}
            <div className={styles.meta}>
              <span>
                {wishlist.items.length}{" "}
                {wishlist.items.length === 1 ? "wish" : "wishes"}, chosen with
                love
              </span>
              <a href={`#${giftTarget}`}>
                Take a look <Icon name="arrow" />
              </a>
            </div>
          </div>
          <div className={styles.art} aria-hidden="true">
            <span className={styles.artHalo} />
            {wishlist.cover === "minimal" && (
              <span className={styles.count}>
                {String(wishlist.items.length).padStart(2, "0")}
              </span>
            )}
            <Image
              src={design.artwork}
              alt=""
              className={styles.illustration}
              width={400}
              height={500}
              sizes="(max-width: 600px) 100px, 320px"
              priority={!preview}
            />
            {wishlist.cover === "hearts" && (
              <span className={styles.artCaption}>for you.</span>
            )}
            {wishlist.cover === "journal" && (
              <span className={styles.artNote}>a few little wishes</span>
            )}
          </div>
        </header>
        {isSpecialDesign(wishlist.cover) && (
          <div className={styles.collectionRibbon}>
            <span aria-hidden="true">✦</span>
            <p>{design.note}</p>
            <span aria-hidden="true">✦</span>
          </div>
        )}
        {wishlist.cover === "christmas" && !preview && <ChristmasEffects />}
        <div className={styles.collectionSurface}>
          <WishlistCollection
            sampleContent={sampleContent}
            items={wishlist.items}
            showPrices={wishlist.show_prices}
            showGoals={wishlist.show_goals}
            preview={preview}
            design={wishlist.cover}
          />
          {wishlist.items.length > 0 && (
            <div className={styles.closing}>
              <Image src={brandArtwork.heart} width={32} height={32} alt="" />
              <p>
                Thoughtful is more than enough.
                <br />
                No gift is ever expected.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

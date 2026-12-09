import Link from "next/link";
import { Share } from "@/components/share";
import { StoryDownload } from "./story-download";
import styles from "./share-actions.module.css";
import type { WishlistTheme } from "@/domain/wishlist-theme";

export function WishlistShareActions({
  slug,
  title,
  theme = "wishfully",
  showPreview = false,
}: {
  slug: string;
  title: string;
  theme?: WishlistTheme;
  showPreview?: boolean;
}) {
  const path = `/wishlists/${slug}`;
  const qr = `/api/wishlist-qr/${slug}`;
  return (
    <div className={styles.actions}>
      <Share path={path} title={title} compact primary showLink />
      <StoryDownload
        slug={slug}
        title={title}
        theme={theme}
        className={styles.story}
      />
      <div className={styles.links}>
        {showPreview && <Link href={path}>Open public wishlist</Link>}
        <a href={`${qr}?download=1`} aria-label="Download QR for this wishlist">
          Download QR
        </a>
      </div>
      <div className={styles.note}>
        <img
          src={qr}
          width={88}
          height={88}
          alt="QR code for the public wishlist"
          loading="lazy"
        />
        <p>
          Anyone with the link can view and forward your wishlist, including any
          payment details you add.
        </p>
      </div>
    </div>
  );
}

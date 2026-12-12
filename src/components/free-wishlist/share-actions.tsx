import { designEntitlements } from "@/server/design-entitlements";
import { wishlistAccount } from "@/server/free-wishlists";
import { ActionError } from "@/server/result";
import { unlockWishlistDesign } from "@/app/wishlists/account-actions";
import type { WishlistAccess } from "@/domain/free-wishlist";
import Link from "next/link";
import { wishlistPublicPath } from "@/domain/wishlist-link";
import { Share } from "@/components/share";
import { StoryDownload } from "./story-download";
import styles from "./share-actions.module.css";
import type { WishlistTheme } from "@/domain/wishlist-theme";

export async function WishlistShareActions({
  slug,
  customSlug,
  title,
  theme = "wishfully",
  showPreview = false,
  access = null,
}: {
  slug: string;
  customSlug?: string | null;
  title: string;
  theme?: WishlistTheme;
  showPreview?: boolean;
  access?: WishlistAccess | null;
}) {
  let member = false;
  let designAccess = await designEntitlements();
  try {
    const account = await wishlistAccount();
    member = Boolean(account);
    designAccess = await designEntitlements(account?.id);
  } catch (error) {
    if (!(error instanceof ActionError)) throw error;
  }
  const path = wishlistPublicPath({ slug, custom_slug: customSlug });
  const qr = `/api/wishlist-qr/${slug}`;
  return (
    <div className={styles.actions}>
      <Share path={path} title={title} compact primary showLink />
      <StoryDownload
        designAccess={designAccess}
        member={member}
        unlock={unlockWishlistDesign.bind(null, access, slug)}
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

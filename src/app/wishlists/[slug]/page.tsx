import type { Metadata } from "next";
import Link from "next/link";
import { readFreeWishlist, wishlistDate } from "@/server/free-wishlists";
import { WishlistUnavailable } from "@/components/free-wishlist/unavailable";
import { WishlistShareActions } from "@/components/free-wishlist/share-actions";
import { WishlistPresentation } from "@/components/free-wishlist/presentation";
import styles from "@/components/free-wishlist/public-page.module.css";
import { pageMetadata } from "@/server/seo";
import { wishlistThemeStyle } from "@/components/free-wishlist/wishlist-theme";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const wishlist = await readFreeWishlist((await params).slug);
  return pageMetadata({
    title: wishlist
      ? `${wishlist.title} | Wishfully`
      : "Wishlist unavailable | Wishfully",
    description:
      "Looking for a gift idea? Open this wishlist to see what they’d love, including any cash gifts they’ve added. No account needed.",
    ...(wishlist
      ? {
          path: "/wishlists/" + wishlist.slug,
          wishlistPreview: { title: wishlist.title, theme: wishlist.theme },
        }
      : {}),
  });
}
export default async function FreeWishlist({ params }: Props) {
  const { slug } = await params;
  const wishlist = await readFreeWishlist(slug);
  if (!wishlist) return <WishlistUnavailable />;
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
      <section className={styles.sharing}>
        <div className={styles.sharingIntro}>
          <p className="eyebrow">A LITTLE HELP FOR LATER</p>
          <h2>Keep this wishlist handy.</h2>
          <p>Copy the link, send it to someone or save a wishlist Story.</p>
          <Link href="/wishlists/new">Make your own free wishlist</Link>
        </div>
        <WishlistShareActions
          slug={slug}
          title={wishlist.title}
          theme={wishlist.theme}
        />
      </section>
      <p className="subtle">
        <Link href={"/wishlists/" + slug + "/report"}>
          Report this wishlist
        </Link>
      </p>
    </div>
  );
}

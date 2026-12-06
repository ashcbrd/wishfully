import { CashGift } from "@/components/free-wishlist/cash-gift";
import { BrandSymbol } from "@/components/icons/brand-symbol";
import type { Metadata } from "next";
import Link from "next/link";
import { readFreeWishlist, wishlistDate } from "@/server/free-wishlists";
import { WishlistUnavailable } from "@/components/free-wishlist/unavailable";
import { Share } from "@/components/share";
import { pesos } from "@/domain/validation";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const wishlist = await readFreeWishlist((await params).slug);
  return {
    title: wishlist
      ? `${wishlist.title} | Wishfully`
      : "Wishlist unavailable | Wishfully",
    description: "A few thoughtful gift ideas, shared with love.",
  };
}
export default async function FreeWishlist({ params }: Props) {
  const { slug } = await params;
  const wishlist = await readFreeWishlist(slug);
  if (!wishlist) return <WishlistUnavailable />;
  return (
    <div className="free-wishlist-public">
      <div className="free-wishlist-heading">
        <span className="public-wishlist-symbol">
          <BrandSymbol name="gift" />
        </span>
        <p className="eyebrow">A FEW THINGS I’D LOVE</p>
        <h1>{wishlist.title}</h1>
        {wishlist.message && (
          <p className="wishlist-message">{wishlist.message}</p>
        )}
        <p className="subtle">
          Just gift ideas, shared with love. There’s no pressure to bring
          anything.
        </p>
      </div>
      {wishlist.items.length === 0 ? (
        <section className="empty-state">
          <h2>A little wish is on its way.</h2>
          <p>
            Gift ideas will appear here when they’re added. Check back soon.
          </p>
        </section>
      ) : (
        <div className="free-wishlist-grid">
          {wishlist.items.map((item) => (
            <article
              className={
                "gift-card" + (item.kind === "cash" ? " cash-gift-card" : "")
              }
              key={item.id}
            >
              {item.image_id ? (
                <img
                  src={"/api/wishlist-image/" + item.image_id}
                  alt={item.name}
                  width={400}
                  height={300}
                  loading="lazy"
                />
              ) : (
                <div className="gift-photo-placeholder" aria-hidden="true">
                  <BrandSymbol
                    name={item.kind === "cash" ? "envelope" : "gift"}
                    size={96}
                  />
                </div>
              )}
              {item.kind === "cash" && <p className="eyebrow">A CASH GIFT</p>}
              <h2>{item.name}</h2>
              {(item.kind === "item" || item.price > 0) && (
                <p className="gift-price">
                  {item.kind === "cash" ? "Savings goal: " : ""}
                  {pesos(item.price)}
                </p>
              )}
              {item.variant && <p>{item.variant}</p>}
              {item.description && <p>{item.description}</p>}
              {item.notes && <p className="subtle">{item.notes}</p>}
              {item.kind === "cash" && (
                <CashGift methods={item.payment_methods} />
              )}
              {item.url && (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer noopener ugc"
                >
                  View gift at store
                </a>
              )}
            </article>
          ))}
        </div>
      )}
      <div className="wishlist-public-note">
        <p>
          Prices are added by the wishlist creator. Check the store for current
          prices and availability. This list does not track reservations or
          purchases. Cash gifts are sent outside Wishfully through your chosen
          payment app. We do not collect money, track contributions or confirm
          transfers.
        </p>
        <p>Available until {wishlistDate(wishlist.expires_at)}.</p>
      </div>
      <section className="wishlist-share-footer">
        <h2>A little inspiration for someone you love.</h2>
        <Share path={"/wishlists/" + slug} title={wishlist.title} />
        <a href={"/api/wishlist-qr/" + slug + "?download=1"}>
          Download wishlist QR
        </a>
        <p>
          <Link className="button-link" href="/wishlists/new">
            Create your own free wishlist
          </Link>
        </p>
        <p className="subtle">
          No account needed. Ready for Christmas and every occasion after.
        </p>
      </section>
      <p className="subtle">
        <Link href={"/wishlists/" + slug + "/report"}>
          Report this wishlist
        </Link>
      </p>
    </div>
  );
}

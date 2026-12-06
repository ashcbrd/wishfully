import { BrandSymbol } from "@/components/icons/brand-symbol";
import { PageIntro } from "@/components/page-intro";
import { Icon } from "@/components/icons/icon";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { ownedFreeWishlist, wishlistDate } from "@/server/free-wishlists";
import { Form } from "@/app/forms";
import { WishlistGiftFields } from "@/components/free-wishlist/gift-fields";
import { PaymentMethodEditor } from "@/components/free-wishlist/payment-method-editor";
import { WishlistImageEditor } from "@/components/free-wishlist/image-editor";
import { Share } from "@/components/share";
import { PrivateWishlistLink } from "@/components/free-wishlist/private-link";
import { WishlistDetailsFields } from "@/components/free-wishlist/details-fields";
import { WishlistUnavailable } from "@/components/free-wishlist/unavailable";
import { pesos } from "@/domain/validation";
export const metadata = {
  title: "Edit your wishlist | Wishfully",
  description:
    "Your private wishlist editor. Keep this editing link to yourself.",
  robots: { index: false, follow: false },
};
import {
  updateFreeWishlist,
  saveFreeGift,
  deleteFreeWishlist,
} from "../../actions";
export default async function EditFreeWishlist({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const wishlist = await ownedFreeWishlist(token);
  if (!wishlist) return <WishlistUnavailable editing />;
  const path = "/wishlists/" + wishlist.slug;
  return (
    <div className="wishlist-editor">
      <PageIntro eyebrow="YOUR FREE WISHLIST" title={wishlist.title}>
        <p>
          Expires {wishlistDate(wishlist.expires_at)}. Editing does not extend
          this date.
        </p>
      </PageIntro>
      <PrivateWishlistLink path={"/wishlists/edit/" + token} />
      <div className="editor-layout">
        <div className="editor-main">
          <nav className="editor-mobile-nav" aria-label="Wishlist sections">
            <a href="#add-gift">Add a gift</a>
            <a href="#wishlist-sharing">Link and QR code</a>
          </nav>
          <div className="collection-heading">
            <h2>
              Your gift ideas{" "}
              <span className="subtle">{wishlist.items.length} / 30</span>
            </h2>
            <a className="button-link" href="#add-gift">
              <Icon name="plus" /> Add a gift
            </a>
          </div>
          {wishlist.items.length === 0 && (
            <div className="empty-collection">
              <BrandSymbol name="gift" />
              <h3>Add your first gift idea.</h3>
              <p>
                What have you had your eye on? Add an item or a cash gift below.
                It appears on your public wishlist as soon as you save it.
              </p>
            </div>
          )}
          {wishlist.items.map((item) => (
            <article key={item.id} className="free-gift-editor">
              <div className="free-gift-summary">
                {item.image_id ? (
                  <img
                    src={"/api/wishlist-image/" + item.image_id}
                    alt={item.name}
                    width={96}
                    height={96}
                  />
                ) : (
                  <span className="gift-mini-placeholder">
                    <BrandSymbol name="gift" />
                  </span>
                )}
                <div>
                  <h3>{item.name}</h3>
                  <p>
                    {item.kind === "cash"
                      ? item.price
                        ? "Savings goal: " + pesos(item.price)
                        : "Cash gift · Any amount is appreciated"
                      : pesos(item.price)}
                  </p>
                </div>
              </div>
              <details>
                <summary>Edit gift</summary>
                <Form
                  action={saveFreeGift.bind(
                    null,
                    token,
                    wishlist.revision,
                    item.id,
                    false,
                  )}
                  label="Save gift changes"
                >
                  <WishlistGiftFields value={item} />
                </Form>
              </details>
              {item.kind === "cash" ? (
                <PaymentMethodEditor
                  credential={token}
                  revision={wishlist.revision}
                  item={item}
                />
              ) : (
                <WishlistImageEditor
                  credential={token}
                  revision={wishlist.revision}
                  gift={item.id}
                  image={item.image_id}
                />
              )}
              <details>
                <summary>Remove this gift</summary>
                <p>This removes the gift from your shared wishlist.</p>
                <Form
                  action={saveFreeGift.bind(
                    null,
                    token,
                    wishlist.revision,
                    item.id,
                    true,
                  )}
                  label="Remove gift"
                />
              </details>
            </article>
          ))}
          {wishlist.items.length < 30 && (
            <section id="add-gift">
              <p className="eyebrow">SOMETHING YOU’D LOVE</p>
              <h2>Add a gift</h2>
              <Form
                action={saveFreeGift.bind(
                  null,
                  token,
                  wishlist.revision,
                  randomUUID(),
                  false,
                )}
                label="Add gift idea"
              >
                <WishlistGiftFields key={wishlist.revision} />
              </Form>
            </section>
          )}
        </div>
        <aside className="editor-rail">
          <section className="wishlist-sharing" id="wishlist-sharing">
            <div>
              <h2>Share your wishlist.</h2>
              <p>
                Ready to share? Send this link or QR code in a message, Story or
                invitation. They both open your public wishlist.
              </p>
              <Link href={path}>Open public wishlist</Link>
              <Share path={path} title={wishlist.title} />
              <a href={"/api/wishlist-qr/" + wishlist.slug + "?download=1"}>
                Download wishlist QR
              </a>
              <p className="subtle">
                Anyone with this link can see and forward your wishlist,
                including payment details you add. The wishlist QR opens your
                list; it does not send a payment.
              </p>
            </div>
            <img
              src={"/api/wishlist-qr/" + wishlist.slug}
              width={180}
              height={180}
              alt="QR code for the public wishlist"
            />
          </section>
          <details>
            <summary>Wishlist name and message</summary>
            <Form
              action={updateFreeWishlist.bind(null, token, wishlist.revision)}
              label="Save wishlist details"
            >
              <WishlistDetailsFields value={wishlist} />
            </Form>
          </details>
        </aside>
      </div>
      <details className="danger-zone">
        <summary>Delete this wishlist</summary>
        <p>
          This permanently removes the wishlist and disables its public link.
        </p>
        <Form
          action={deleteFreeWishlist.bind(null, token)}
          label="Delete wishlist"
        >
          <label>
            Type DELETE to confirm
            <input name="confirm" autoComplete="off" required />
          </label>
        </Form>
      </details>
    </div>
  );
}

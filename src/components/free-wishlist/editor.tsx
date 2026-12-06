import { BrandSymbol } from "@/components/icons/brand-symbol";
import { PageIntro } from "@/components/page-intro";
import { Icon } from "@/components/icons/icon";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { wishlistDate } from "@/server/free-wishlists";
import type { EditableWishlist, WishlistAccess } from "@/domain/free-wishlist";
import { wishlistEditorPath } from "@/domain/free-wishlist";
import { WishlistAccountPrompt } from "./account-prompt";
import { Form } from "@/app/forms";
import { WishlistGiftFields } from "@/components/free-wishlist/gift-fields";
import { PaymentMethodEditor } from "@/components/free-wishlist/payment-method-editor";
import { WishlistImageEditor } from "@/components/free-wishlist/image-editor";
import { Share } from "@/components/share";
import { PrivateWishlistLink } from "@/components/free-wishlist/private-link";
import { WishlistDetailsFields } from "@/components/free-wishlist/details-fields";
import { pesos } from "@/domain/validation";
import {
  updateFreeWishlist,
  saveFreeGift,
  deleteFreeWishlist,
} from "@/app/wishlists/actions";
export function WishlistEditor({
  wishlist,
  access,
}: {
  wishlist: EditableWishlist;
  access: WishlistAccess;
}) {
  const path = "/wishlists/" + wishlist.slug;
  return (
    <div className="wishlist-editor">
      <PageIntro eyebrow="YOUR FREE WISHLIST" title={wishlist.title}>
        <p>
          Expires {wishlistDate(wishlist.expires_at)}. Editing does not extend
          this date.
        </p>
      </PageIntro>
      {"token" in access ? (
        <PrivateWishlistLink path={wishlistEditorPath(access)} />
      ) : (
        <div className="private-wishlist-link">
          <p>
            Saved to your free account.{" "}
            <Link href="/wishlists/mine">Find your wishlists</Link> on any
            device when you sign in.
          </p>
        </div>
      )}
      <div className="editor-layout">
        <div className="editor-main">
          <nav className="editor-mobile-nav" aria-label="Wishlist sections">
            <a href="#add-gift">Add a gift</a>
            <a href="#wishlist-sharing">Link and QR code</a>
          </nav>
          <div className="collection-heading">
            <h2>
              Your gift ideas{" "}
              <span className="subtle">
                {wishlist.items.length} / {wishlist.item_limit}
              </span>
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
                    access,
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
                  access={access}
                  revision={wishlist.revision}
                  item={item}
                />
              ) : (
                <WishlistImageEditor
                  access={access}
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
                    access,
                    wishlist.revision,
                    item.id,
                    true,
                  )}
                  label="Remove gift"
                />
              </details>
            </article>
          ))}
          {wishlist.items.length < wishlist.item_limit ? (
            <section id="add-gift">
              <p className="eyebrow">SOMETHING YOU’D LOVE</p>
              <h2>Add a gift</h2>
              <Form
                action={saveFreeGift.bind(
                  null,
                  access,
                  wishlist.revision,
                  randomUUID(),
                  false,
                )}
                label="Add gift idea"
              >
                <WishlistGiftFields key={wishlist.revision} />
              </Form>
            </section>
          ) : (
            <section id="add-gift">
              <h2>
                {wishlist.items.length > wishlist.item_limit
                  ? "Your existing gifts are safe."
                  : "Your list is ready to share."}
              </h2>
              <p>
                {wishlist.items.length > wishlist.item_limit
                  ? "You can keep and edit every gift already here. New gifts follow the updated item limit."
                  : "You can still edit, remove and share your gifts."}
              </p>
              {wishlist.account_linked ? (
                <p>
                  Your free account allows up to {wishlist.item_limit} items per
                  wishlist. To add another gift, reduce this list to fewer than{" "}
                  {wishlist.item_limit} items.
                </p>
              ) : (
                <WishlistAccountPrompt access={access} />
              )}
              <a href="#wishlist-sharing">Share this wishlist</a>
            </section>
          )}
          {!wishlist.account_linked &&
            wishlist.items.length < wishlist.item_limit && (
              <WishlistAccountPrompt access={access} />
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
              action={updateFreeWishlist.bind(null, access, wishlist.revision)}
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
          action={deleteFreeWishlist.bind(null, access)}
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

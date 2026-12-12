import { designEntitlements } from "@/server/design-entitlements";
import { unlockWishlistDesign } from "@/app/wishlists/account-actions";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { BrandSymbol } from "@/components/icons/brand-symbol";
import { Form } from "@/app/forms";
import { wishlistDate, wishlistAccount } from "@/server/free-wishlists";
import {
  wishlistEditorPath,
  type EditableWishlist,
  type WishlistAccess,
} from "@/domain/free-wishlist";
import { pesos } from "@/domain/validation";
import {
  updateFreeWishlist,
  saveFreeGift,
  saveWishlistAppearance,
  publishFreeWishlist,
  removeFreeGiftImage,
  reorderWishlistGifts,
} from "@/app/wishlists/actions";
import { WishlistEditorNavigation } from "./editor-navigation";
import { WishlistAccountPrompt } from "./account-prompt";
import { WishlistGiftFields } from "./gift-fields";
import { PaymentMethodEditor } from "./payment-method-editor";
import { WishlistShareActions } from "./share-actions";
import { WishlistReturnLink } from "./return-link";
import { WishlistCustomLink } from "./custom-link";
import { WishlistAppearance } from "./appearance";
import { PrivateWishlistLink } from "./private-link";
import { WishlistDetailsFields } from "./details-fields";
import { WishlistGiftOrder } from "./gift-order";
import { WishlistActionDialog } from "./action-dialog";
import { DeleteWishlist } from "./delete-wishlist";
import { WishlistImage, WishlistMediaProvider } from "./wishlist-image";

export async function WishlistEditor({
  wishlist,
  access,
}: {
  wishlist: EditableWishlist;
  access: WishlistAccess;
}) {
  const account = await wishlistAccount();
  const canUploadPaymentQr = Boolean(account);
  const designAccess = await designEntitlements(account?.id);
  const published = Boolean(wishlist.published_at);
  const atLimit = wishlist.items.length >= wishlist.item_limit;
  return (
    <WishlistMediaProvider access={access}>
      <div className="wishlist-editor">
        <header className="wishlist-editor-heading">
          <WishlistReturnLink slug={wishlist.source_slug} />
          {"id" in access && <Link href="/wishlists/mine">← My wishlists</Link>}
          <p className="eyebrow">
            {published ? "PUBLISHED WISHLIST" : "PRIVATE DRAFT"}
          </p>
          <h1>{wishlist.title}</h1>
          <p>
            {published
              ? "Your shared link is live. Saved changes appear there immediately."
              : "Add your gifts and make it yours. Publish when you’re ready to share."}
          </p>
          <p className="subtle">
            Expires {wishlistDate(wishlist.expires_at)}. Publishing and editing
            do not extend this date.
          </p>
        </header>
        <WishlistEditorNavigation
          atLimit={atLimit}
          count={wishlist.items.length}
          published={published}
        />
        <div className="editor-layout">
          <div className="editor-main">
            {renderGiftComposer()}
            <section
              id="wishlist-gift-editor"
              className="wishlist-gift-collection"
              tabIndex={-1}
            >
              <div className="collection-heading">
                <h2>
                  Your gifts{" "}
                  <span className="subtle">
                    {wishlist.items.length} / {wishlist.item_limit}
                  </span>
                </h2>
              </div>
              {!wishlist.items.length && (
                <p className="subtle">Your saved gifts will appear here.</p>
              )}
              <WishlistGiftOrder
                items={wishlist.items.map(({ id, name }) => ({ id, name }))}
                save={reorderWishlistGifts.bind(
                  null,
                  access,
                  wishlist.revision,
                )}
              >
                {wishlist.items.map((item) => (
                  <article key={item.id} className="free-gift-editor">
                    <div className="free-gift-summary">
                      {item.image_id ? (
                        <WishlistImage
                          mediaId={item.image_id}
                          alt={item.name}
                          width={96}
                          height={96}
                        />
                      ) : (
                        <span className="gift-mini-placeholder">
                          <BrandSymbol
                            name={item.kind === "cash" ? "envelope" : "gift"}
                          />
                        </span>
                      )}
                      <div>
                        <h3 id={`gift-${item.id}`} tabIndex={-1}>
                          {item.name}
                        </h3>
                        {(item.kind === "cash" || item.price !== null) && (
                          <p>
                            {item.kind === "cash"
                              ? item.price
                                ? "Savings goal: " + pesos(item.price)
                                : "Cash gift · Any amount"
                              : item.price !== null
                                ? "Around " + pesos(item.price)
                                : null}
                          </p>
                        )}
                      </div>
                    </div>
                    {item.kind === "cash" &&
                      !item.payment_methods.some(
                        (method) => method.account || method.image_id,
                      ) && (
                        <p className="subtle">
                          Receiving details not added yet. Add an account number
                          or payment QR so people can send a gift.
                        </p>
                      )}
                    <div className="wishlist-row-actions">
                      <WishlistActionDialog
                        label="Edit gift"
                        title={`Edit ${item.name}`}
                        icon="edit"
                        closeOnSuccess
                      >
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
                          <WishlistGiftFields
                            value={item}
                            access={access}
                            canUploadPaymentQr={canUploadPaymentQr}
                          />
                        </Form>
                        {item.kind === "item" && item.image_id && (
                          <Form
                            action={removeFreeGiftImage.bind(
                              null,
                              access,
                              wishlist.revision,
                              item.id,
                              null,
                            )}
                            label="Remove photo"
                            variant="secondary"
                          />
                        )}
                      </WishlistActionDialog>
                      {item.kind === "cash" && (
                        <WishlistActionDialog
                          label={
                            item.payment_methods.length
                              ? "Receiving details"
                              : "Add receiving details"
                          }
                          title={`Receiving details for ${item.name}`}
                        >
                          <PaymentMethodEditor
                            canUploadPaymentQr={canUploadPaymentQr}
                            access={access}
                            revision={wishlist.revision}
                            item={item}
                          />
                        </WishlistActionDialog>
                      )}
                      <WishlistActionDialog
                        label="Remove gift"
                        title={`Remove ${item.name}?`}
                        icon="trash"
                        danger
                      >
                        <p>
                          This removes the gift and any photos or receiving
                          details saved with it.
                        </p>
                        <Form
                          action={saveFreeGift.bind(
                            null,
                            access,
                            wishlist.revision,
                            item.id,
                            true,
                          )}
                          label="Remove gift"
                          variant="danger"
                        />
                      </WishlistActionDialog>
                    </div>
                  </article>
                ))}
              </WishlistGiftOrder>
              {wishlist.items.length > 0 && (
                <div className="wishlist-next-actions">
                  {!atLimit && (
                    <a className="button-link secondary" href="#add-gift">
                      Add another gift
                    </a>
                  )}
                  <a className="button-link" href="#wishlist-sharing">
                    {published ? "Share wishlist" : "Review and publish"}
                  </a>
                </div>
              )}
            </section>
            {!wishlist.account_linked &&
              !atLimit &&
              (published || wishlist.items.length > 0) && (
                <WishlistAccountPrompt access={access} />
              )}
          </div>
          <aside className="editor-rail">
            <section
              className="wishlist-sharing"
              id="wishlist-sharing"
              tabIndex={-1}
            >
              <p className="eyebrow">
                {published ? "READY TO SHARE" : "ONLY YOU CAN SEE THIS"}
              </p>
              <h2>
                {published ? "Your wishlist is ready." : "Ready to publish?"}
              </h2>
              {published ? (
                <>
                  <p>Send a link or create an image for your Story.</p>
                  <WishlistShareActions
                    access={access}
                    slug={wishlist.slug}
                    customSlug={wishlist.custom_slug}
                    title={wishlist.title}
                    theme={wishlist.theme}
                    showPreview
                  />
                </>
              ) : (
                <p>
                  Publishing makes your gifts and any receiving details visible
                  to anyone with your link.
                </p>
              )}
              <Form
                action={publishFreeWishlist.bind(
                  null,
                  access,
                  wishlist.revision,
                )}
                label="Publish wishlist"
                focusOnSuccess
                completed={published}
                disabled={!wishlist.items.length}
              />
              {!published && (
                <>
                  {!wishlist.items.length && (
                    <p className="subtle">Add your first gift to publish.</p>
                  )}
                  <p className="subtle">
                    Your link and QR code will appear here after publishing.
                  </p>
                </>
              )}
            </section>
            <WishlistCustomLink wishlist={wishlist}>
              <WishlistAppearance
                designAccess={designAccess}
                member={wishlist.account_linked}
                wishlistId={wishlist.id}
                unlock={unlockWishlistDesign.bind(null, access, wishlist.slug)}
                saved={{
                  theme: wishlist.theme,
                  cover: wishlist.cover,
                  show_prices: wishlist.show_prices,
                  show_goals: wishlist.show_goals,
                }}
                display_name={wishlist.display_name}
                title={wishlist.title}
                message={wishlist.message}
                items={wishlist.items}
                action={saveWishlistAppearance.bind(
                  null,
                  access,
                  wishlist.revision,
                )}
                published={published}
              />
            </WishlistCustomLink>
            <section className="wishlist-details-action">
              <div className="wishlist-details-copy">
                <h3>Wishlist details</h3>
                <p className="subtle">
                  Update the name or your message to family and friends.
                </p>
              </div>
              <WishlistActionDialog
                label="Edit name and message"
                title="Wishlist name and message"
                icon="edit"
                closeOnSuccess
              >
                <Form
                  action={updateFreeWishlist.bind(
                    null,
                    access,
                    wishlist.revision,
                  )}
                  label="Save wishlist details"
                >
                  <WishlistDetailsFields value={wishlist} />
                </Form>
              </WishlistActionDialog>
            </section>
            {"token" in access && (
              <PrivateWishlistLink
                path={
                  "token" in access
                    ? "/wishlists/open#" + access.token
                    : wishlistEditorPath(access)
                }
              />
            )}
          </aside>
        </div>
        <footer className="wishlist-editor-footer">
          <p className="subtle">No longer need this wishlist?</p>
          <DeleteWishlist access={access} title={wishlist.title} iconOnly />
        </footer>
      </div>
    </WishlistMediaProvider>
  );

  function renderGiftComposer() {
    return (
      <section id="add-gift" className="wishlist-add-gift" tabIndex={-1}>
        <h2>
          {atLimit
            ? `You have ${wishlist.items.length} gift ideas`
            : wishlist.items.length
              ? "Add another gift"
              : "Add your first gift"}
        </h2>
        {atLimit ? (
          <>
            <p>
              You can still edit or remove gifts. Your{" "}
              {wishlist.account_linked
                ? "free account"
                : "account-free wishlist"}{" "}
              allows up to {wishlist.item_limit} items.
            </p>
            {!wishlist.account_linked && (
              <WishlistAccountPrompt access={access} />
            )}
          </>
        ) : (
          <p className="subtle">
            Add a gift idea with an optional photo, or choose a cash gift.
          </p>
        )}
        <Form
          action={saveFreeGift.bind(
            null,
            access,
            wishlist.revision,
            randomUUID(),
            false,
          )}
          label="Add gift"
          className="wishlist-gift-form"
          focusOnSuccess
          completed={atLimit}
          draft={{
            key: `wishfully:gift:${wishlist.id}`,
            fields: [
              "kind",
              "name",
              "url",
              "price",
              "variant",
              "description",
              "notes",
            ],
          }}
        >
          <WishlistGiftFields
            key={wishlist.revision}
            access={access}
            canUploadPaymentQr={canUploadPaymentQr}
          />
        </Form>
      </section>
    );
  }
}

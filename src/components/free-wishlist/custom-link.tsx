import { Form } from "@/app/forms";
import { claimWishlistLink } from "@/app/wishlists/link-actions";
import type { EditableWishlist } from "@/domain/free-wishlist";
import { origin } from "@/server/config";
import styles from "./custom-link.module.css";

export function WishlistCustomLink({
  wishlist,
  children,
}: {
  wishlist: EditableWishlist;
  children: React.ReactNode;
}) {
  const host = new URL(origin()).host;
  return (
    <section className={styles.section} aria-labelledby="custom-link-title">
      <h3 id="custom-link-title">Make it feel like you.</h3>
      {wishlist.account_linked && (
        <>
          {wishlist.custom_slug ? (
            <>
              <p className={styles.saved}>
                {host}/{wishlist.custom_slug}
              </p>
              <p className="subtle">
                Your custom link is saved.{" "}
                {wishlist.published_at
                  ? "It opens this wishlist."
                  : "Publish your wishlist to make it live."}
              </p>
            </>
          ) : (
            <>
              <p className="subtle">
                Make your link easy to remember, like {host}/asther.
              </p>
            </>
          )}
          <Form
            action={claimWishlistLink.bind(
              null,
              wishlist.id,
              wishlist.revision,
            )}
            label="Save custom link"
            className={styles.form}
            completed={Boolean(wishlist.custom_slug)}
            focusOnSuccess
          >
            <label htmlFor="custom-wishlist-link">Your link name</label>
            <div className={styles.input}>
              <span aria-hidden="true">{host}/</span>
              <input
                id="custom-wishlist-link"
                name="custom_slug"
                required
                minLength={3}
                maxLength={30}
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="off"
                spellCheck={false}
                aria-describedby="custom-link-help custom-link-stability"
                placeholder="your-name"
              />
            </div>
            <p id="custom-link-help" className="subtle">
              3 to 30 letters, numbers or single hyphens. Start with a letter.
            </p>
            <p id="custom-link-stability" className="subtle">
              Choose carefully. Each wishlist gets one custom link, which cannot
              be changed. It expires with the wishlist and won’t be given to
              someone else.
            </p>
          </Form>
        </>
      )}
      {children}
    </section>
  );
}

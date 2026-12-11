import { CustomLinkForm } from "./custom-link-form";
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
          {!wishlist.custom_slug && (
            <CustomLinkForm
              host={host}
              action={claimWishlistLink.bind(
                null,
                wishlist.id,
                wishlist.revision,
              )}
            />
          )}
        </>
      )}
      {children}
    </section>
  );
}

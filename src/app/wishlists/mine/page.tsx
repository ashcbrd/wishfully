import Link from "next/link";
import { redirect } from "next/navigation";
import { PageIntro } from "@/components/page-intro";
import {
  accountWishlists,
  wishlistAccount,
  wishlistDate,
} from "@/server/free-wishlists";
import { Form } from "@/app/forms";
import { logout } from "@/app/actions";
import { ActionError } from "@/server/result";
import { BrandSymbol } from "@/components/icons/brand-symbol";
import { Icon } from "@/components/icons/icon";
import { DeleteWishlist } from "@/components/free-wishlist/delete-wishlist";
import { wishlistThemeStyle } from "@/components/free-wishlist/wishlist-theme";
import { accountGiftLimit } from "@/domain/free-wishlist";
import styles from "./mine.module.css";

export const metadata = {
  title: "My wishlists | Wishfully",
  robots: { index: false, follow: false },
};
export default async function MyWishlists() {
  let user;
  try {
    user = await wishlistAccount();
  } catch (error) {
    if (!(error instanceof ActionError)) throw error;
    return (
      <PageIntro eyebrow="YOUR ACCOUNT" title="Your wishlists are unavailable.">
        <p>{error.message}</p>
        <Link href="/account">Open account settings</Link>
      </PageIntro>
    );
  }
  if (!user) redirect("/login");
  const lists = await accountWishlists(user.id);
  return (
    <div className={styles.dashboard}>
      <header className={styles.header}>
        <div>
          <p className="eyebrow">YOUR FREE ACCOUNT</p>
          <h1>My wishlists</h1>
          <p>Finish a draft, add a few more wishes or share a list you love.</p>
        </div>
        {lists.length > 0 && (
          <Link className="button-link" href="/wishlists/new">
            Create a wishlist
          </Link>
        )}
      </header>
      {lists.length ? (
        <div className={styles.collection}>
          {[
            {
              title: "Drafts",
              items: lists.filter((list) => !list.published_at),
            },
            {
              title: "Published",
              items: lists.filter((list) => list.published_at),
            },
          ]
            .filter((group) => group.items.length)
            .map((group) => (
              <section key={group.title}>
                <h2 className={styles.groupTitle}>
                  {group.title} <span>{group.items.length}</span>
                </h2>
                {group.items.map((list) => (
                  <article
                    key={list.id}
                    className={styles.row}
                    style={wishlistThemeStyle(list.theme)}
                  >
                    <div className={styles.art} aria-hidden="true">
                      <BrandSymbol name="gift" size={80} />
                    </div>
                    <div className={styles.details}>
                      <h3>
                        <Link href={"/wishlists/mine/" + list.id}>
                          {list.title}
                        </Link>
                      </h3>
                      <p>
                        {list.free_wishlist_items[0]?.count ?? 0}{" "}
                        {list.free_wishlist_items[0]?.count === 1
                          ? "gift"
                          : "gifts"}{" "}
                        ·{" "}
                        {list.published_at
                          ? "Ready to share"
                          : "Only you can see this"}
                      </p>
                      <p className={styles.expiry}>
                        Expires {wishlistDate(list.expires_at)}
                      </p>
                    </div>
                    <div className={styles.actions}>
                      <Link
                        className="wishlist-icon-action"
                        href={"/wishlists/mine/" + list.id}
                        aria-label={`Edit ${list.title}`}
                        data-tooltip="Edit wishlist"
                      >
                        <Icon name="edit" />
                      </Link>
                      {list.published_at && (
                        <Link
                          href={"/wishlists/" + list.slug}
                          aria-label={`View ${list.title}`}
                          className="wishlist-icon-action"
                          data-tooltip="View public wishlist"
                        >
                          <Icon name="view" />
                        </Link>
                      )}
                      <DeleteWishlist
                        access={{ id: list.id }}
                        title={list.title}
                        label="Delete"
                        iconOnly
                      />
                    </div>
                  </article>
                ))}
              </section>
            ))}
        </div>
      ) : (
        <section className={styles.empty}>
          <div className={styles.emptyArt} aria-hidden="true">
            <BrandSymbol name="gift" size={176} />
          </div>
          <div>
            <p className="eyebrow">A LITTLE ROOM FOR WISHES</p>
            <h2>What would you love to receive?</h2>
            <p>
              Start a private draft. Add gift ideas, photos or a cash gift, then
              publish when it feels ready.
            </p>
            <Link className="button-link" href="/wishlists/new">
              Create your first wishlist
            </Link>
          </div>
        </section>
      )}
      <div className={styles.help}>
        <p>
          Up to {accountGiftLimit} gifts per wishlist. Drafts and published
          lists expire 30 days after creation.
        </p>
        <p>
          Made a list without an account? Open its private editing link and
          choose “Save to a free account”.
        </p>
      </div>
      <footer className={styles.footer}>
        <Link href="/account">Account and privacy</Link>
        <Form action={logout} label="Sign out" variant="secondary" />
      </footer>
    </div>
  );
}

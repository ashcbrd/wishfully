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
    <div className="account-wishlists">
      <PageIntro eyebrow="YOUR FREE ACCOUNT" title="Your wishlists, all here.">
        <p>
          Up to 20 items per list. Each list expires 30 days after creation,
          even when saved to an account.
        </p>
      </PageIntro>
      <Link className="button-link" href="/wishlists/new">
        Create a wishlist
      </Link>
      {lists.length ? (
        <div className="account-wishlist-list">
          {lists.map((list) => (
            <article key={list.id}>
              <div>
                <h2>
                  <Link href={"/wishlists/mine/" + list.id}>{list.title}</Link>
                </h2>
                <p className="subtle">
                  Expires {wishlistDate(list.expires_at)}
                </p>
              </div>
              <Link href={"/wishlists/" + list.slug}>View public wishlist</Link>
            </article>
          ))}
        </div>
      ) : (
        <p className="empty-collection">
          No saved wishlists yet. Create one here, or open a private editing
          link and choose “Save to a free account”.
        </p>
      )}
      <p className="subtle">
        A list you made without an account appears here only after you save it
        to this account. We cannot recover an unsaved list from its public link.
      </p>
      <p>
        <Link href="/account">Account and privacy</Link>
      </p>
      <Form action={logout} label="Sign out" />
    </div>
  );
}

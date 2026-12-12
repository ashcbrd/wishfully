import { FormSurface } from "@/components/controls/form-surface";
import Link from "next/link";
import { validPersonalInvite } from "@/server/personal-invites";
import { BrandSymbol } from "@/components/icons/brand-symbol";
import { acceptInvite } from "./actions";
import styles from "../../account/invite/invite.module.css";
export const metadata = {
  title: "You're invited | Wishfully",
  robots: { index: false, follow: false },
};
export default async function InviteWelcome({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const valid = await validPersonalInvite(code);
  return (
    <section className={styles.welcome}>
      <BrandSymbol name="envelope" size={160} />
      <p className="eyebrow">A LITTLE INVITATION</p>
      <h1>
        {valid ? "Your wishes belong here." : "This invitation is unavailable."}
      </h1>
      <p>
        {valid
          ? "A friend invited you to Wishfully. Gather the things you love, then share your wishlist with the people who ask."
          : "You can still create your own wishlist for free."}
      </p>
      {valid ? (
        <FormSurface action={acceptInvite.bind(null, code)}>
          <button type="submit">Create your wishlist</button>
        </FormSurface>
      ) : (
        <Link className="button-link" href="/wishlists/new">
          Create your wishlist
        </Link>
      )}
      {valid && (
        <p className="subtle">
          No account needed to start. Sign up and publish your first wishlist to
          help your friend unlock three special designs.
        </p>
      )}
    </section>
  );
}

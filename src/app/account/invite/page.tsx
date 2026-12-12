import { wishlistDesigns } from "@/components/free-wishlist/designs";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { wishlistAccount } from "@/server/free-wishlists";
import { designEntitlements } from "@/server/design-entitlements";
import { personalInviteLink } from "@/server/personal-invites";
import { referralGoal, referralDesigns } from "@/domain/special-designs";
import { Share } from "@/components/share";
import styles from "./invite.module.css";
export const metadata = {
  title: "Invite friends | Wishfully",
  robots: { index: false, follow: false },
};
export default async function InviteFriends() {
  const user = await wishlistAccount();
  if (!user) redirect("/login");
  const [access, path] = await Promise.all([
    designEntitlements(user.id),
    personalInviteLink(user.id),
  ]);
  const count = Math.min(access.referrals, referralGoal);
  const unlocked = count === referralGoal;
  return (
    <div className={styles.page}>
      <header>
        <p className="eyebrow">GOOD THINGS ARE BETTER SHARED</p>
        <h1>Invite friends.</h1>
        <p>Three friends. Three special design sets. All yours together.</p>
      </header>
      <section className={styles.invite}>
        <div>
          <h2>
            {unlocked
              ? "Your designs are unlocked!"
              : "A little closer with every friend."}
          </h2>
          <p>
            Share your personal invite link. You don’t need to create a wishlist
            first.
          </p>
          <Share
            path={path}
            title="Come make a wishlist on Wishfully"
            primary
            showLink
            linkLabel="Your personal invite link"
          />
        </div>
        <div className={styles.progress}>
          <strong>
            {count}/{referralGoal}
          </strong>
          <p>
            {unlocked
              ? "All three design sets unlocked"
              : "friends have published their first wishlist"}
          </p>
          <progress
            max={referralGoal}
            value={count}
            aria-label="Qualifying referrals"
          />
          <p>
            {unlocked
              ? "Choose your new look in wishlist appearance or the Story designer."
              : `${referralGoal - count} more to unlock every design below.`}
          </p>
          {unlocked && (
            <Link className="button-link" href="/wishlists/mine">
              Open my wishlists
            </Link>
          )}
        </div>
      </section>
      <section>
        <h2>
          {unlocked ? "Ready for your next wishlist" : "Your three rewards"}
        </h2>
        <p>
          Each set includes a Story design, public wishlist and matching gift
          details.
        </p>
        <div className={styles.designs}>
          {referralDesigns.map((id) => (
            <article key={id}>
              <Link
                href={`/wishlists/sample/christmas?design=${id}`}
                aria-label={`Preview ${wishlistDesigns[id].name}`}
              >
                <Image
                  src={`/brand/story-thumbnails/wishfully/${id}.webp`}
                  width={216}
                  height={384}
                  alt={`${wishlistDesigns[id].name} Story preview`}
                />
              </Link>
              <div>
                <span className={styles.badge}>
                  {unlocked ? "Unlocked" : "Unlocks at 3 referrals"}
                </span>
                <h3>{wishlistDesigns[id].name}</h3>
                <Link href={`/wishlists/sample/christmas?design=${id}`}>
                  Preview design
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className={styles.explanation}>
        <h2>What counts as a referral?</h2>
        <ol>
          <li>
            A new friend opens your invite link, or chooses Create your own
            wishlist from your public wishlist.
          </li>
          <li>
            They sign up for a free account and publish their first wishlist
            with at least one gift.
          </li>
          <li>
            You get one referral. Reach three and all three sets unlock
            together.
          </li>
        </ol>
        <p className="subtle">
          Clicks, drafts, existing accounts and repeat referrals don’t count.
          Personal invites are remembered in the same browser for 30 days.
          Christmas is a separate seasonal design for signed-in users.
        </p>
      </section>
    </div>
  );
}

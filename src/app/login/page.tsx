import { pendingDesignReturn } from "@/server/design-return";
import { pendingWishlistClaim } from "@/server/free-wishlist-browser";
import { eventsEnabled } from "@/domain/launch";
import { CelebrationPanel, PageIntro } from "@/components/page-intro";
import Link from "next/link";
import { WishlistSignIn } from "@/components/free-wishlist/sign-in";
import { GoogleSignIn, SignInFeedback } from "@/components/google-sign-in";

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const { error } = await searchParams;
  if (
    !eventsEnabled ||
    (await pendingWishlistClaim()) ||
    (await pendingDesignReturn())
  )
    return <WishlistSignIn error={error} />;
  return (
    <div className="onboarding-layout auth-layout">
      <CelebrationPanel>
        <p className="eyebrow">YOUR EVENTS, IN ONE PLACE</p>
        <h2>
          Send invitations.
          <br />
          Keep track of guest replies.
        </h2>
        <p>
          Save event details, manage RSVPs and add an optional wishlist. Your
          guests can open their invitation without an account.
        </p>
      </CelebrationPanel>
      <div className="auth-page">
        <PageIntro
          eyebrow="WELCOME TO WISHFULLY"
          title="Sign in to manage your events."
          icon="envelope"
        >
          <p>
            Hosting an event? Sign in with Google to save and publish your
            invitation.
          </p>
        </PageIntro>
        <p className="subtle">
          Just want to share gift ideas?{" "}
          <Link href="/wishlists/new">
            Create a free wishlist without an account
          </Link>
          .
        </p>
        <SignInFeedback error={error} />
        <GoogleSignIn />
        <p>
          <Link href="/account">Open account settings</Link>
        </p>
      </div>
    </div>
  );
}

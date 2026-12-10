import { pendingDesignReturn } from "@/server/design-return";
import { pendingWishlistClaim } from "@/server/free-wishlist-browser";
import { eventsEnabled } from "@/domain/launch";
import { CelebrationPanel, PageIntro } from "@/components/page-intro";
import Link from "next/link";
import { requestReset } from "../auth/actions";
import { Form } from "../forms";
import { login, signup, logout } from "../actions";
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
            Hosting an event? Sign in or create a free account to save and
            publish your invitation.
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
        <Form action={login} label="Sign in">
          <label>
            Email
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
        </Form>
        {eventsEnabled && (
          <details>
            <summary>New here? Create a free account</summary>
            <Form action={signup} label="Create free account">
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                />
              </label>
              <label>
                Password (at least 12 characters)
                <input
                  name="password"
                  type="password"
                  minLength={12}
                  autoComplete="new-password"
                  required
                />
              </label>
            </Form>
            <p className="subtle">
              See how we handle your information in our{" "}
              <Link href="/privacy">privacy and retention policy</Link>.
            </p>
          </details>
        )}
        <p>
          <Link href="/account">Open account settings</Link>
        </p>
        <details>
          <summary>Forgot your password?</summary>
          <Form action={requestReset} label="Send password reset">
            <label>
              Email
              <input type="email" name="email" required autoComplete="email" />
            </label>
          </Form>
        </details>
        <details>
          <summary>Switch accounts</summary>
          <Form action={logout} label="Sign out" />
        </details>
      </div>
    </div>
  );
}

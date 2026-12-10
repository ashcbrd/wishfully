import Link from "next/link";
import { Form } from "@/app/forms";
import { login, logout } from "@/app/actions";
import { requestReset } from "@/app/auth/actions";
import { PageIntro } from "@/components/page-intro";
import { db } from "@/lib/supabase";
import { pendingWishlistClaim } from "@/server/free-wishlist-browser";
import {
  cancelWishlistSignIn,
  saveWishlistToAccount,
} from "@/app/wishlists/account-actions";

import { GoogleSignIn, SignInFeedback } from "@/components/google-sign-in";

export async function WishlistSignIn({ error }: { error?: string | string[] }) {
  const pending = await pendingWishlistClaim();
  const client = await db();
  const {
    data: { user },
  } = await client.auth.getUser();
  return (
    <div className="wishlist-auth-page">
      <PageIntro eyebrow="YOUR FREE ACCOUNT" title="Keep your wishes together.">
        <p>
          {user
            ? "Your wishlists are saved to your account, ready to edit on any device."
            : "Unlock all wishlist and Story designs, save up to 20 items, and find your lists on any device. Sign in with Google. It’s free."}
        </p>
      </PageIntro>
      <SignInFeedback error={error} />
      {pending && (
        <p className="notice">
          Your wishlist is ready to save to your account. Its gifts, public link
          and QR code will stay the same.
        </p>
      )}
      {user ? (
        <section>
          <p>Signed in as {user.email}.</p>
          {pending ? (
            <Form
              action={saveWishlistToAccount.bind(null, pending)}
              label="Save wishlist to this account"
            />
          ) : (
            <Link className="button-link" href="/wishlists/mine">
              Open my wishlists
            </Link>
          )}
          <p>
            <Link href="/account">Account settings</Link>
          </p>
          <Form action={logout} label="Sign out" variant="secondary" />
        </section>
      ) : (
        <>
          <GoogleSignIn />
          <p className="subtle">
            Signing in does not subscribe you to marketing emails.{" "}
            <Link href="/privacy">Privacy and retention</Link>
          </p>
          <details>
            <summary>Sign in with an existing password</summary>
            <Form action={login} label="Sign in">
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
                Password
                <input
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                />
              </label>
            </Form>
            <Form action={requestReset} label="Send password reset">
              <label>
                Recovery email
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                />
              </label>
            </Form>
          </details>
        </>
      )}
      <Form
        action={cancelWishlistSignIn}
        variant="secondary"
        label={
          pending
            ? "Keep my wishlist without an account"
            : user
              ? "Create another wishlist"
              : "Create a wishlist without an account"
        }
      />
    </div>
  );
}

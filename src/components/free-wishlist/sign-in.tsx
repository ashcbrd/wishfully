import Link from "next/link";
import { Form } from "@/app/forms";
import { login, logout } from "@/app/actions";
import { requestReset } from "@/app/auth/actions";
import { PageIntro } from "@/components/page-intro";
import { db } from "@/lib/supabase";
import { pendingWishlistClaim } from "@/server/free-wishlist-browser";
import {
  cancelWishlistSignIn,
  requestWishlistCode,
  saveWishlistToAccount,
} from "@/app/wishlists/account-actions";

export async function WishlistSignIn() {
  const pending = await pendingWishlistClaim();
  const client = await db();
  const {
    data: { user },
  } = await client.auth.getUser();
  return (
    <div className="wishlist-auth-page">
      <PageIntro eyebrow="YOUR FREE ACCOUNT" title="Keep your wishes together.">
        <p>
          Save up to 20 items per wishlist and edit on any device. Enter your
          email to sign in or create a free account. No password needed.
        </p>
      </PageIntro>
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
          <Form action={logout} label="Sign out" />
        </section>
      ) : (
        <>
          <Form action={requestWishlistCode} label="Email me a code">
            <label>
              Email address
              <input
                name="email"
                type="email"
                autoComplete="email"
                maxLength={254}
                required
              />
            </label>
          </Form>
          <p className="subtle">
            We’ll email a sign-in code. This does not subscribe you to marketing
            emails. <Link href="/privacy">Privacy and retention</Link>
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
        label={
          pending
            ? "Keep my wishlist without an account"
            : "Create a wishlist without an account"
        }
      />
    </div>
  );
}

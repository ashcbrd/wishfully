import Link from "next/link";
import { pendingDesignReturn } from "@/server/design-return";
import { Form } from "@/app/forms";
import { PageIntro } from "@/components/page-intro";
import { db } from "@/lib/supabase";
import { pendingWishlistClaim } from "@/server/free-wishlist-browser";
import {
  cancelWishlistSignIn,
  continueWishlistSignIn,
} from "@/app/wishlists/account-actions";

import { GoogleSignIn, SignInFeedback } from "@/components/google-sign-in";

export async function WishlistSignIn({ error }: { error?: string | string[] }) {
  const pending = await pendingWishlistClaim();
  const design = await pendingDesignReturn();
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
            : "Unlock every design, save up to 20 items and choose a custom wishlist link. Find your lists on any device. Sign in with Google. It’s free."}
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
          {pending || design ? (
            <Form
              action={continueWishlistSignIn}
              label={
                pending
                  ? "Save wishlist to this account"
                  : "Continue to your design"
              }
            />
          ) : (
            <Link className="button-link" href="/wishlists/mine">
              Open my wishlists
            </Link>
          )}
          <p>
            <Link href="/account">Account settings</Link>
          </p>
        </section>
      ) : (
        <>
          <GoogleSignIn />
          <p className="subtle">
            Signing in does not subscribe you to marketing emails.{" "}
            <Link href="/privacy">Privacy and retention</Link>
          </p>
        </>
      )}
      <Form
        action={cancelWishlistSignIn}
        className="wishlist-auth-alternative"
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

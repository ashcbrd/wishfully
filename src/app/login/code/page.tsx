import { redirect } from "next/navigation";
import Link from "next/link";
import { wishlistEmail } from "@/server/wishlist-auth";
import { Form } from "@/app/forms";
import { PageIntro } from "@/components/page-intro";
import {
  requestWishlistCode,
  verifyWishlistCode,
  cancelWishlistSignIn,
} from "@/app/wishlists/account-actions";

export default async function VerifyCode() {
  const email = await wishlistEmail();
  if (!email) redirect("/login");
  return (
    <div className="wishlist-auth-page">
      <PageIntro eyebrow="CHECK YOUR EMAIL" title="Your code is on its way.">
        <p>
          Enter the six-digit code sent to {email}. Keep this page open while
          you check your inbox.
        </p>
      </PageIntro>
      <Form action={verifyWishlistCode} label="Verify and continue">
        <label>
          Email code
          <input
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
          />
        </label>
      </Form>
      <details>
        <summary>Didn’t get a code?</summary>
        <p>
          Check your spam folder. If you request another code, use the newest
          one.
        </p>
        <Form action={requestWishlistCode} label="Send another code">
          <input type="hidden" name="email" value={email} />
        </Form>
      </details>
      <p>
        <Link href="/login">Use a different email</Link>
      </p>
      <Form action={cancelWishlistSignIn} label="Continue without signing in" />
    </div>
  );
}

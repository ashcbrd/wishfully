import { Form } from "@/app/forms";
import { signInWithGoogle } from "@/app/auth/google/actions";
import { googleAuthEnabled } from "@/server/google-auth";
import localFont from "next/font/local";
import styles from "./google-sign-in.module.css";

const googleSans = localFont({
  src: "../app/fonts/google-sans-medium.woff2",
  weight: "500",
  display: "swap",
});

export function GoogleSignIn() {
  const enabled = googleAuthEnabled();
  return (
    <div className={styles.root}>
      <Form
        action={signInWithGoogle}
        disabled={!enabled}
        navigateOnSuccess
        label={
          <span className={`${styles.label} ${googleSans.className}`}>
            <img src="/brand/google-g.png" width={200} height={204} alt="" />
            <span>Sign in with Google</span>
          </span>
        }
      />
      {!enabled && (
        <p className="subtle">
          Google sign-in is temporarily unavailable. You can still create a
          wishlist without an account.
        </p>
      )}
    </div>
  );
}

const messages = {
  google_unavailable:
    "Google sign-in is temporarily unavailable. Please try again later.",
  google_cancelled:
    "Google sign-in was canceled. Your wishlist is still here. Try again whenever you’re ready.",
  google_failed: "We couldn’t complete Google sign-in. Please try again.",
  google_expired: "That sign-in attempt expired. Start again in this browser.",
  google_save:
    "You’re signed in, but we couldn’t save that wishlist to your account. Use its private editing link to try again, or open your account settings.",
  confirmation:
    "That sign-in or recovery link is unavailable. Please try again.",
};
export function SignInFeedback({ error }: { error?: string | string[] }) {
  const message =
    typeof error === "string" && Object.hasOwn(messages, error)
      ? messages[error as keyof typeof messages]
      : null;
  return message ? (
    <p className="wf-error" role="alert">
      {message}
    </p>
  ) : null;
}

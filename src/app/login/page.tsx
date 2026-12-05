import { CelebrationPanel, PageIntro } from "@/components/page-intro";
import Link from "next/link";
import { requestReset } from "../auth/actions";
import { Form } from "../forms";
import { login, signup, logout } from "../actions";
export default function Login() {
  return (
    <div className="onboarding-layout auth-layout">
      <CelebrationPanel>
        <p className="eyebrow">FOR EVERY REASON TO CELEBRATE</p>
        <h2>
          Bring your people.
          <br />
          We’ll keep the details together.
        </h2>
        <p>
          Invitations, wishlists and all the little things that make it yours.
        </p>
      </CelebrationPanel>
      <div className="auth-page">
        <PageIntro
          eyebrow="WELCOME TO WISHFULLY"
          title="A little closer to your big day."
          icon="envelope"
        >
          <p>
            Sign in to save and share your invitations. Your guests won’t need
            an account.
          </p>
        </PageIntro>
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
        <details>
          <summary>New here? Create a free account</summary>
          <Form action={signup} label="Create free account">
            <label>
              Email
              <input name="email" type="email" autoComplete="email" required />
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

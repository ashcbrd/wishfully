import { eventsEnabled } from "@/domain/launch";
import { PageIntro } from "@/components/page-intro";
import Link from "next/link";
import { host } from "@/lib/supabase";
import { service } from "@/server/service";
import { Form } from "../forms";
import {
  requestDeletion,
  cancelDeletion,
  restoreEvent,
  verifyMfa,
  removeMfa,
} from "./actions";
import { EnrollMfa } from "@/components/mfa";
export const dynamic = "force-dynamic";
export default async function Account() {
  let auth;
  try {
    auth = await host();
  } catch {
    return (
      <PageIntro
        eyebrow="YOUR SPACE"
        title="A home for your celebrations."
        icon="seal"
      >
        <p>Sign in to manage your account, privacy and security.</p>
        <Link className="button-link" href="/login">
          Sign in to manage your account
        </Link>
      </PageIntro>
    );
  }
  const { client, user } = auth;
  const [{ data: deletion }, { data: deleted }, { data: factors }] =
    await Promise.all([
      service()
        .from("account_deletions")
        .select("requested_at")
        .eq("user_id", user.id)
        .maybeSingle(),
      service()
        .from("events")
        .select("id,title,deleted_at")
        .eq("owner_id", user.id)
        .not("deleted_at", "is", null),
      client.auth.mfa.listFactors(),
    ]);
  return (
    <div className="account-settings">
      <PageIntro eyebrow="YOUR ACCOUNT" title="Account and privacy" icon="seal">
        <p>{user.email}</p>
        <Link href="/wishlists/mine">My wishlists</Link>
      </PageIntro>
      <section>
        <h2>Your information</h2>
        <p className="subtle">
          Your data, payment records and account preferences.
        </p>
        <Link href="/api/account/export" download prefetch={false}>
          Download my account data
        </Link>
        {eventsEnabled && (
          <p>
            <Link href="/payments/result">Payment history</Link>
          </p>
        )}
      </section>
      <section>
        <h2>Authenticator security</h2>
        <p className="subtle">
          Add an extra layer of protection to your account.
        </p>
        <EnrollMfa />
        {factors?.totp
          .filter((f) => f.status === "verified")
          .map((f) => (
            <section key={f.id}>
              <p>{f.friendly_name ?? "Authenticator"}</p>
              <Form
                action={verifyMfa.bind(null, f.id)}
                label="Verify this session"
              >
                <label>
                  Code
                  <input
                    name="code"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    required
                    autoComplete="one-time-code"
                  />
                </label>
              </Form>
              <Form
                action={removeMfa.bind(null, f.id)}
                label="Remove authenticator"
                variant="danger"
              />
            </section>
          ))}
      </section>
      {eventsEnabled && (
        <section>
          <h2>Deleted events</h2>
          {!deleted?.length && (
            <p className="subtle">
              No deleted events. Your celebrations are right where you left
              them.
            </p>
          )}
          {deleted?.map((e) => (
            <article key={e.id}>
              <p>
                {e.title} · deletion requested {e.deleted_at}
              </p>
              <Form
                action={restoreEvent.bind(null, e.id)}
                label="Restore within grace period"
              />
            </article>
          ))}
        </section>
      )}
      <section className="danger-zone">
        <h2>Account deletion</h2>
        {deletion ? (
          <>
            <p>Account deletion requested {deletion.requested_at}.</p>
            <Form action={cancelDeletion} label="Cancel account deletion" />
          </>
        ) : (
          <Form
            action={requestDeletion}
            label="Request account deletion"
            variant="danger"
          >
            <p>
              Saved wishlists and events disappear immediately. The account and
              its data are deleted after 30 days. Wishlist expiry still applies
              during that period. Minimal payment and audit records follow the
              published retention policy.
            </p>
            <label>
              Type DELETE MY ACCOUNT
              <input name="confirmation" required />
            </label>
          </Form>
        )}
      </section>
    </div>
  );
}

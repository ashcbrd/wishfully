import { CelebrationPanel, PageIntro } from "@/components/page-intro";
import { BrandSymbol } from "@/components/icons/brand-symbol";
import Link from "next/link";
import { host, configured } from "@/lib/supabase";

export default async function Dashboard() {
  if (!configured())
    return (
      <>
        <h1>We’ll be ready soon.</h1>
        <p>
          Event hosting is being set up. You can still{" "}
          <Link href="/new">start a draft</Link> in this browser.
        </p>
      </>
    );
  let context;
  try {
    context = await host();
  } catch {
    return (
      <div className="onboarding-layout dashboard-welcome">
        <CelebrationPanel>
          <p className="eyebrow">ROOM FOR EVERY OCCASION</p>
          <h2>
            Your celebrations,
            <br />
            all together.
          </h2>
        </CelebrationPanel>
        <div className="welcome-actions">
          <PageIntro
            eyebrow="YOUR CELEBRATIONS"
            title="Good things start with an invitation."
            icon="calendar"
          >
            <p>
              Keep your invitations, guest replies and wishlists together in one
              place.
            </p>
          </PageIntro>
          <Link className="button-link" href="/login">
            Sign in to manage your events
          </Link>
          <p>
            <Link href="/new">Start an invitation</Link>
          </p>
        </div>
      </div>
    );
  }
  const { data: events, error } = await context.client
    .from("events")
    .select("id,title,status")
    .order("created_at", { ascending: false });
  return (
    <>
      <PageIntro eyebrow="YOUR CELEBRATIONS" title="My events" icon="calendar">
        <p>A place for every birthday, big day and new beginning.</p>
        <Link className="button-link" href="/new">
          Create or resume a draft
        </Link>
      </PageIntro>
      {error ? (
        <p role="alert">
          We couldn’t load your events. Please refresh to try again.
        </p>
      ) : events?.length ? (
        <div className="event-grid">
          {events.map((e) => (
            <article className="event-card" key={e.id}>
              <div className="event-card-top">
                <span className="page-symbol">
                  <BrandSymbol name="envelope" />
                </span>
                <span className="status-badge">{e.status}</span>
              </div>
              <Link href={"/events/" + e.id}>{e.title}</Link>
              <span className="subtle">
                Manage invitation, guests and gifts
              </span>
            </article>
          ))}
        </div>
      ) : (
        <section className="empty-state">
          <span className="page-symbol">
            <BrandSymbol name="envelope" />
          </span>
          <h2>Something worth celebrating?</h2>
          <p>
            Your saved events will appear here. Start with a name, a date and
            the people you love.
          </p>
          <Link href="/new">Create your first invitation</Link>
        </section>
      )}
    </>
  );
}

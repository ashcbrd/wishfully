import { FormSurface } from "@/components/controls/form-surface";
import { Select } from "@/components/controls/select";
import { Icon } from "./icons/icon";
import { Share } from "./share";
import { randomBytes } from "node:crypto";
import Link from "next/link";
import { service } from "@/server/service";
import { digest } from "@/server/credentials";
import { Form } from "@/app/forms";
import { reserve } from "@/app/actions";
import { saveResponse, reportEvent } from "@/app/guest-actions";
import { pesos } from "@/domain/validation";

type Gift = {
  id: string;
  name: string;
  price: number;
  quantity: number;
  available: number;
  variant: string;
  url: string;
  description: string;
  notes: string;
  price_recorded_at: string;
  media_id: string | null;
};
export async function Shared({
  params,
  searchParams,
  wishlistOnly = false,
  invitationOnly = false,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ invite?: string; budget?: string }>;
  wishlistOnly?: boolean;
  invitationOnly?: boolean;
}) {
  const { slug } = await params;
  const { invite = "", budget } = await searchParams;
  const c = service();
  const { data: e, error } = await c.rpc(
    invitationOnly ? "read_invitation" : "read_event_v2",
    {
      public_slug: slug,
      invite_digest: invite ? digest(invite) : "",
    },
  );
  if (error || !e) {
    const { data: state } = await c.rpc(
      invitationOnly ? "invitation_link_state" : "invitation_state",
      {
        public_slug: slug,
        invite_digest: invite ? digest(invite) : "",
      },
    );
    return (
      <>
        <h1>
          {state === "expired"
            ? "This invitation has expired"
            : state === "canceled"
              ? "This event was canceled"
              : "Invitation unavailable"}
        </h1>
        <p>
          Ask the host for current details. Private management links remain
          usable during the retention period.
        </p>
      </>
    );
  }
  if (wishlistOnly && !e.has_wishlist)
    return (
      <>
        <h1>No wishlist is enabled</h1>
        <Link
          href={
            "/w/" +
            slug +
            (invite ? "?invite=" + encodeURIComponent(invite) : "")
          }
        >
          Open the invitation
        </Link>
      </>
    );
  await c.rpc("record_metric", { metric: "invitation_view" });
  const { data: gallery } = await c.rpc("read_gallery", {
    eid: e.id,
    invite_digest: invite ? digest(invite) : "",
  });
  const filtered = e.items.filter(
    (i: Gift) => !budget || i.price <= Number(budget) * 100,
  );
  return (
    <div className="guest-content">
      {wishlistOnly && (
        <>
          <h1>{e.title}: wishlist</h1>
          <Link href={"/w/" + slug + "?invite=" + encodeURIComponent(invite)}>
            View invitation and RSVP
          </Link>
        </>
      )}
      <Share
        path={
          (invitationOnly ? "/i/" : wishlistOnly ? "/wishlist/" : "/w/") +
          slug +
          (invite ? "?invite=" + encodeURIComponent(invite) : "")
        }
        title={e.title}
      />
      {!wishlistOnly && (
        <section
          className={"invitation " + e.template + " font-" + e.font_preset}
          style={{ borderColor: e.accent }}
        >
          {e.cover_path && (
            <img
              src={
                "/api/media/" + e.id + "?invite=" + encodeURIComponent(invite)
              }
              alt="Invitation artwork"
              style={{ maxWidth: "100%" }}
            />
          )}
          <span className="invitation-seal">
            <Icon name="envelope" />
          </span>
          <p className="eyebrow">YOU’RE INVITED</p>
          <h1>{e.title}</h1>
          <p>
            {new Date(e.starts_at).toLocaleString("en-PH", {
              timeZone: "Asia/Manila",
              dateStyle: "long",
              timeStyle: "short",
            })}{" "}
            · Philippine time
          </p>
          <p>{e.message}</p>
          <p>{e.location}</p>
          <a
            href={
              "https://www.google.com/maps/search/?api=1&query=" +
              encodeURIComponent(e.location)
            }
            rel="noreferrer"
          >
            Open Google Maps
          </a>
          <p>{e.motif}</p>
          <p>
            {e.children_welcome
              ? "Children welcome within your party limit."
              : "This is an adults-only event."}
          </p>
          <p>{e.host_contact}</p>
          <a
            href={
              "/api/calendar/" +
              slug +
              "?invite=" +
              encodeURIComponent(invite) +
              (invitationOnly ? "&view=invitation" : "")
            }
          >
            Add to calendar
          </a>
        </section>
      )}
      {!wishlistOnly &&
        (!e.rsvp_deadline || new Date(e.rsvp_deadline) > new Date() ? (
          <Form
            action={saveResponse.bind(
              null,
              slug,
              invite,
              randomBytes(32).toString("hex"),
              e.custom_questions,
              invitationOnly,
            )}
            label="Save RSVP"
            className="rsvp-panel"
          >
            <h2>Can you make it?</h2>
            <p className="subtle">
              No account needed. Save the private link after replying so you can
              make changes later.
            </p>
            <p>
              {e.household_label ? e.household_label + " · " : ""}Up to{" "}
              {e.party_limit} {e.party_limit === 1 ? "guest" : "guests"}
            </p>
            <label>
              Your name
              <input name="name" required maxLength={120} />
            </label>
            <div className="wf-field">
              Response
              <Select
                name="attending"
                label={"Response"}
                options={[
                  { value: "yes", label: "Going" },
                  { value: "no", label: "Not attending" },
                ]}
              />
            </div>
            <label>
              Names of everyone attending (one per line)
              <textarea name="members" maxLength={2500} />
            </label>
            {e.custom_questions.map((q: string, i: number) => (
              <label key={i}>
                {q}
                <input name={"question_" + i} maxLength={500} />
              </label>
            ))}
          </Form>
        ) : (
          <p>RSVP deadline has passed.</p>
        ))}
      {gallery?.map((m: { id: string }) => (
        <img
          key={m.id}
          src={
            "/api/media/" +
            e.id +
            "?media=" +
            m.id +
            "&invite=" +
            encodeURIComponent(invite)
          }
          alt="Event gallery photo"
          className="gallery-image"
        />
      ))}
      {e.has_wishlist && (
        <>
          <p className="eyebrow">A FEW GIFT IDEAS</p>
          <h2>Something they’ll love.</h2>
          <p>
            Being there is what matters most. If you’d like to bring a gift,
            choose something from the wishlist. Reserving a gift does not
            purchase it.
          </p>
          {process.env.ENABLE_AFFILIATES === "true" && (
            <p>
              Some retailer links are affiliate links. The app may earn a
              commission on eligible purchases.
            </p>
          )}
          <FormSurface method="get" className="budget-form">
            <input type="hidden" name="invite" value={invite} />
            <label>
              Your budget (₱)
              <input
                name="budget"
                type="number"
                min="0"
                defaultValue={budget}
              />
            </label>
            <button>Filter gifts</button>
          </FormSurface>
          {filtered.length === 0 && (
            <p className="notice">
              No gifts match this budget yet. Try a higher amount or check back
              soon.
            </p>
          )}
          <div className="gift-grid">
            {filtered.map((i: Gift) => (
              <article className="gift-card" key={i.id}>
                <h3>{i.name}</h3>
                <p className="gift-price">{pesos(i.price)}</p>
                {i.variant && <p>{i.variant}</p>}
                <p className="subtle">
                  Price added{" "}
                  {new Date(i.price_recorded_at).toLocaleDateString("en-PH", {
                    timeZone: "Asia/Manila",
                    dateStyle: "medium",
                  })}
                </p>
                {i.media_id && (
                  <img
                    src={
                      "/api/media/" +
                      e.id +
                      "?media=" +
                      i.media_id +
                      "&invite=" +
                      encodeURIComponent(invite)
                    }
                    alt={i.name}
                    width={240}
                  />
                )}
                <p>{i.description}</p>
                <p>{i.notes}</p>
                <p>
                  {i.available} available · {i.quantity - i.available} taken
                </p>
                {i.url && (
                  <a
                    href={
                      "/go/" + i.id + "?invite=" + encodeURIComponent(invite)
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    View at retailer
                  </a>
                )}
                {(!e.gifting_deadline ||
                  new Date(e.gifting_deadline) > new Date()) && (
                  <Form
                    action={reserve.bind(
                      null,
                      slug,
                      i.id,
                      randomBytes(32).toString("hex"),
                      invite,
                    )}
                    label={i.available > 0 ? "Reserve gift" : "Fully reserved"}
                    disabled={i.available <= 0}
                  >
                    <label>
                      Quantity
                      <input
                        name="quantity"
                        type="number"
                        min="1"
                        max={Math.max(1, i.available)}
                        defaultValue="1"
                        required
                      />
                    </label>
                  </Form>
                )}
              </article>
            ))}
          </div>
          <p className="subtle">
            Prices were recorded when gifts were added. Check the retailer for
            current price and stock. Gift choices stay out of the host
            dashboard.
          </p>
          <Link href="/reservations">
            Manage my reservations on this browser
          </Link>
        </>
      )}
      <details>
        <summary>Report a problem with this invitation</summary>
        <Form action={reportEvent.bind(null, e.id)} label="Report invitation">
          <label>
            Report a problem
            <textarea name="reason" required maxLength={2000} />
          </label>
        </Form>
      </details>
      {!e.hide_branding && (
        <p>
          <Link href="/new">Create your own invitation and wishlist</Link>
        </p>
      )}
    </div>
  );
}

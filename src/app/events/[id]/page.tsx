import { PageIntro } from "@/components/page-intro";
import { Icon } from "@/components/icons/icon";
import { acknowledgeSeating } from "../premium-actions";
import { Share } from "@/components/share";
import { GiftFields } from "@/components/gift-fields";
import Link from "next/link";
import { host } from "@/lib/supabase";
import { Form } from "@/app/forms";
import { EventFields } from "@/components/event-fields";
import { addItem, eventState } from "@/app/actions";
import {
  editEvent,
  editGift,
  hideGift,
  household,
  revokeHousehold,
  deleteEvent,
  offlineResponse,
} from "../actions";
import { uploadMedia, removeMedia } from "../media-actions";
import { pesos, freeExpiry } from "@/domain/validation";
export default async function Event({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let context;
  try {
    context = await host();
  } catch {
    return (
      <p>
        <Link href="/login">Sign in</Link>
      </p>
    );
  }
  const c = context.client;
  const { data: e } = await c.from("events").select("*").eq("id", id).single();
  if (!e) return <p>Event unavailable.</p>;
  const [
    { data: items },
    { data: responses },
    { data: households },
    { data: media },
  ] = await Promise.all([
    c.from("items").select("*").eq("event_id", id),
    c
      .from("rsvps")
      .select("id,name,attending,members,answers,household_id,seating_review")
      .eq("event_id", id),
    c
      .from("households")
      .select("id,label,limit_size,revoked")
      .eq("event_id", id),
    c
      .from("media")
      .select("id,purpose,ready")
      .eq("event_id", id)
      .eq("ready", true),
  ]);
  const local = (v: string | null) =>
    v
      ? new Date(new Date(v).getTime() + 8 * 3600000).toISOString().slice(0, 16)
      : "";
  return (
    <div className="event-workspace">
      <PageIntro eyebrow="YOUR CELEBRATION" title={e.title} icon="calendar">
        <p>
          {e.status} ·{" "}
          {e.expires_at
            ? "Expires " +
              new Date(e.expires_at).toLocaleString("en-PH", {
                timeZone: "Asia/Manila",
              })
            : "Publishing starts 30 days of free hosting."}
        </p>
      </PageIntro>
      {!e.expires_at &&
        new Date(e.starts_at).getTime() > freeExpiry(new Date()).getTime() && (
          <p className="notice">
            This event occurs beyond free hosting. Publishing now would expire
            around{" "}
            {freeExpiry(new Date()).toLocaleString("en-PH", {
              timeZone: "Asia/Manila",
            })}
            . Publish closer to the date during the free launch.
          </p>
        )}
      <div className="workspace-layout">
        <aside className="workspace-rail">
          <p className="eyebrow">EVENT STUDIO</p>
          <nav aria-label="Event tools">
            <a href="#sharing">
              <Icon name="link" /> Sharing
            </a>
            <a href="#event-details">
              <Icon name="envelope" /> Event details
            </a>
            {e.has_wishlist && (
              <a href="#event-gifts">
                <Icon name="gift" /> Wishlist
              </a>
            )}
            <a href="#guest-list">
              <Icon name="calendar" /> Guests and RSVP
            </a>
            <a href={"/api/events/" + id + "/export"}>Export event</a>
            <Link href={"/events/" + id + "/premium"}>Premium tools</Link>
          </nav>
          <p className="subtle">
            Gift reservations stay private. You take care of the celebration.
          </p>
        </aside>
        <div className="workspace-main">
          <section className="sharing-panel" id="sharing">
            <h2>Choose what to share.</h2>
            <p className="subtle">
              Send an invitation to everyone. Include your wishlist for the
              guests you choose. Anyone with a shared link can forward it.
            </p>
            {e.access_mode === "invite_only" ? (
              <p className="notice">
                Personal household links are required. Create one below and
                choose whether to include the wishlist.
              </p>
            ) : (
              <div className="share-grid">
                <div>
                  <h3>Invitation only</h3>
                  <p className="subtle">
                    Event details and RSVP, without gift ideas.
                  </p>
                  <Link href={"/i/" + e.invitation_slug}>Open invitation</Link>
                  <Share path={"/i/" + e.invitation_slug} title={e.title} />
                  <a href={"/api/qr/" + e.invitation_slug + "?view=invitation"}>
                    Download invitation QR
                  </a>
                </div>
                {e.has_wishlist && (
                  <div>
                    <h3>Invitation + wishlist</h3>
                    <p className="subtle">
                      Your invitation, RSVP and gift ideas together.
                    </p>
                    <Link href={"/w/" + e.slug}>
                      Open invitation + wishlist
                    </Link>
                    <Share path={"/w/" + e.slug} title={e.title} />
                    <a href={"/api/qr/" + e.slug}>Download combined QR</a>
                  </div>
                )}
              </div>
            )}
            {e.has_wishlist && e.access_mode !== "invite_only" && (
              <details>
                <summary>Share just the wishlist</summary>
                <p className="subtle">
                  Use this link or QR on an invitation you’ve already designed.
                </p>
                <Link href={"/wishlist/" + e.slug}>Open wishlist</Link>
                <Share path={"/wishlist/" + e.slug} title={e.title} />
                <a href={"/api/qr/" + e.slug + "?view=wishlist"}>
                  Download wishlist QR
                </a>
              </details>
            )}
          </section>
          <label>
            Copyable reminder text
            <textarea
              readOnly
              value={
                "Please RSVP for " +
                e.title +
                " using your invitation link. Gifts are optional."
              }
            />
          </label>
          <h2 id="event-details">Event details</h2>
          <Form
            action={editEvent.bind(null, id, e.revision)}
            label="Save event"
          >
            <EventFields value={e} />
            <fieldset className="form-section">
              <legend>Guest access and deadlines</legend>
              <div className="field-grid">
                <label>
                  Access
                  <select name="access_mode" defaultValue={e.access_mode}>
                    <option value="unlisted">Anyone with link</option>
                    <option value="invite_only">
                      Personal household links only
                    </option>
                  </select>
                </label>
                <label>
                  Default party limit
                  <input
                    name="party_limit"
                    type="number"
                    min="1"
                    max="20"
                    defaultValue={e.party_limit}
                  />
                </label>
                <label>
                  RSVP deadline (Philippines)
                  <input
                    name="rsvp_deadline"
                    type="datetime-local"
                    defaultValue={local(e.rsvp_deadline)}
                  />
                </label>
                <label>
                  Gifting deadline (Philippines)
                  <input
                    name="gifting_deadline"
                    type="datetime-local"
                    defaultValue={local(e.gifting_deadline)}
                  />
                </label>
              </div>
            </fieldset>
            <fieldset className="form-section">
              <legend>Your invitation style</legend>
              <div className="field-grid">
                <label>
                  Template
                  <select name="template" defaultValue={e.template}>
                    <option value="classic-v1">Classic</option>
                    <option value="minimal-v1">Minimal</option>
                    {e.premium_until &&
                      new Date(e.premium_until) > new Date() && (
                        <option value="celebration-v1">Celebration</option>
                      )}
                  </select>
                </label>
                <label>
                  Font
                  <select name="font_preset" defaultValue={e.font_preset}>
                    <option value="system">Clean sans</option>
                    <option value="serif">Serif</option>
                    <option value="rounded">Rounded sans</option>
                  </select>
                </label>
                <label>
                  Accent
                  <input type="color" name="accent" defaultValue={e.accent} />
                </label>
              </div>
            </fieldset>
          </Form>
          <Form action={uploadMedia.bind(null, id)} label="Upload cover">
            <label>
              Invitation image (JPEG, PNG, WebP; max 5 MB)
              <input
                type="file"
                name="image"
                accept="image/jpeg,image/png,image/webp"
                required
              />
            </label>
            <label>
              Crop focus
              <select name="position">
                <option value="centre">Center</option>
                <option value="north">Top</option>
                <option value="south">Bottom</option>
                <option value="east">Right</option>
                <option value="west">Left</option>
              </select>
            </label>
          </Form>
          {media?.map((m) => (
            <article key={m.id}>
              <img
                src={"/api/media/" + id + "?media=" + m.id}
                alt={
                  m.purpose === "cover"
                    ? "Invitation cover"
                    : "Event gallery photo"
                }
                width={240}
              />
              <Form
                action={removeMedia.bind(null, m.id)}
                label="Remove image"
              />
            </article>
          ))}
          <Form action={eventState.bind(null, id)} label="Update publication">
            <label>
              State
              <select name="state">
                <option value="published">Publish</option>
                <option value="unpublished">Unpublish</option>
                <option value="canceled">Cancel event</option>
              </select>
            </label>
          </Form>
          {e.has_wishlist && (
            <>
              <h2 id="event-gifts">Wishlist</h2>
              <p>
                {pesos(e.minimum)}–{pesos(e.maximum)}. Reservation activity is
                hidden. Published gift identity is locked to preserve
                commitments.
              </p>
              <Form action={addItem.bind(null, id)} label="Add gift">
                <GiftFields />
              </Form>
              {items?.map((i) => (
                <article key={i.id}>
                  <h3>{i.name}</h3>
                  <p>
                    {pesos(i.price)} · {i.variant} · {i.quantity} requested ·{" "}
                    {i.hidden ? "Hidden" : "Visible"}
                  </p>
                  {(i.price < e.minimum || i.price > e.maximum) && (
                    <p className="notice">
                      Outside current range; hidden from new selection.
                    </p>
                  )}
                  <Form action={editGift.bind(null, i.id)} label="Save gift">
                    <GiftFields
                      value={i}
                      locked={Boolean(e.first_published_at)}
                    />
                  </Form>
                  <Form
                    action={uploadMedia.bind(null, id)}
                    label="Upload gift image"
                  >
                    <input type="hidden" name="gift" value={i.id} />
                    <input type="hidden" name="position" value="centre" />
                    <label>
                      Gift photo
                      <input
                        type="file"
                        name="image"
                        accept="image/jpeg,image/png,image/webp"
                        required
                      />
                    </label>
                  </Form>
                  <Form
                    action={hideGift.bind(null, i.id)}
                    label={i.hidden ? "Show gift" : "Hide gift"}
                  >
                    <input
                      type="hidden"
                      name="hidden"
                      value={i.hidden ? "false" : "true"}
                    />
                  </Form>
                </article>
              ))}
            </>
          )}
          <h2 id="guest-list">Household invitations</h2>
          <Form action={household.bind(null, id)} label="Create household link">
            <label>
              Invitation type
              <select name="view">
                <option value="invitation">Invitation only</option>
                {e.has_wishlist && (
                  <option value="wishlist">Invitation + wishlist</option>
                )}
              </select>
            </label>
            <label>
              Household label
              <input name="label" maxLength={120} required />
            </label>
            <label>
              Maximum attendees
              <input
                name="capacity"
                type="number"
                min="1"
                max="20"
                defaultValue="1"
              />
            </label>
          </Form>
          {households?.map((h) => (
            <article key={h.id}>
              {h.label} · {h.limit_size} people ·{" "}
              {h.revoked ? "Revoked" : "Active"}
              {!h.revoked && (
                <Form
                  action={revokeHousehold.bind(null, h.id)}
                  label="Revoke link"
                />
              )}
            </article>
          ))}
          <h2>Responses</h2>
          <p>
            Households awaiting reply:{" "}
            {households?.filter(
              (h) =>
                !h.revoked && !responses?.some((r) => r.household_id === h.id),
            ).length ?? 0}
          </p>
          <Form
            action={offlineResponse.bind(null, id)}
            label="Record offline RSVP"
          >
            <label>
              Household
              <select name="household">
                <option value="">New offline response</option>
                {households
                  ?.filter((h) => !h.revoked)
                  .map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.label}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Contact name
              <input name="name" required maxLength={120} />
            </label>
            <label>
              Response
              <select name="attending">
                <option value="yes">Going</option>
                <option value="no">Not attending</option>
              </select>
            </label>
            <label>
              All attendees, one per line
              <textarea name="members" maxLength={2500} />
            </label>
          </Form>
          <p>
            Attending:{" "}
            {responses?.reduce(
              (n, r) => n + (r.attending ? r.members.length : 0),
              0,
            ) ?? 0}
          </p>
          {responses?.map((r) => (
            <article key={r.id}>
              <strong>{r.name}</strong>
              {r.seating_review && (
                <Form
                  action={acknowledgeSeating.bind(null, r.id)}
                  label="Acknowledge seating change"
                />
              )}
              {r.seating_review && (
                <p className="notice">
                  Attendance changed: review and reassign this party’s seats.
                </p>
              )}
              <p>
                {r.attending ? "Going" : "Not attending"} ·{" "}
                {r.members.join(", ")}
              </p>
              {Object.entries(r.answers).map(([k, v]) => (
                <p key={k}>
                  {k}: {String(v)}
                </p>
              ))}
            </article>
          ))}
          <Form action={deleteEvent.bind(null, id)} label="Schedule deletion">
            <p>
              Hides this event immediately; cleanup removes its data after 30
              days.
            </p>
            <label>
              Type DELETE
              <input name="confirm" required />
            </label>
          </Form>
        </div>
      </div>
    </div>
  );
}

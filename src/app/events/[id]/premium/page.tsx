import { Select } from "@/components/controls/select";
import { FileField } from "@/components/controls/file";
import { DateTimeField } from "@/components/controls/date-time";
import { PageIntro } from "@/components/page-intro";
import { Icon } from "@/components/icons/icon";
import { FloorPlan } from "@/components/floor-plan";
import { uploadMedia } from "../../media-actions";
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { host } from "@/lib/supabase";
import { Form } from "@/app/forms";
import {
  buyPremium,
  premiumSettings,
  cohost,
  table,
  removeTable,
  assignSeat,
  removeSeat,
  reminder,
  publishSeats,
  cancelReminder,
} from "../../premium-actions";
import { paymentsEnabled } from "@/server/payments";
export const dynamic = "force-dynamic";
function TableFields({
  value,
}: {
  value?: {
    label: string;
    capacity: number;
    shape: string;
    x: number;
    y: number;
  };
}) {
  return (
    <>
      <label>
        Table name
        <input
          name="label"
          required
          maxLength={80}
          defaultValue={value?.label}
        />
      </label>
      <label>
        Chairs
        <input
          name="capacity"
          type="number"
          min="1"
          max="100"
          defaultValue={value?.capacity ?? 8}
        />
      </label>
      <div className="wf-field">
        Shape
        <Select
          name="shape"
          defaultValue={value?.shape}
          label={"Shape"}
          options={[
            { value: "round", label: "Round" },
            { value: "rectangle", label: "Rectangle" },
          ]}
        />
      </div>
      <label>
        Horizontal position
        <input
          name="x"
          type="number"
          min="-10000"
          max="10000"
          defaultValue={value?.x ?? 0}
        />
      </label>
      <label>
        Vertical position
        <input
          name="y"
          type="number"
          min="-10000"
          max="10000"
          defaultValue={value?.y ?? 0}
        />
      </label>
    </>
  );
}
export default async function Premium({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { client } = await host();
  const { data: e } = await client
    .from("events")
    .select(
      "title,premium_until,revision,custom_questions,hide_branding,seating_published,layout_revision",
    )
    .eq("id", id)
    .single();
  if (!e) return <p>Event unavailable.</p>;
  const active = e.premium_until && new Date(e.premium_until) > new Date();
  if (!active)
    return (
      <div className="premium-page">
        <PageIntro
          eyebrow="A LITTLE MORE ROOM TO PLAN"
          title="Premium event pass"
          icon="calendar"
        >
          <p>More ways to make your celebration feel like you.</p>
        </PageIntro>
        <section className="premium-pass">
          <span className="status-badge">ONE EVENT · NO SUBSCRIPTION</span>
          <p className="premium-price">
            <strong>₱299</strong>
            <span> / event</span>
          </p>
          <p>
            Twelve calendar months from confirmed payment. No automatic renewal.
          </p>
          <ul className="premium-benefits">
            {[
              "Custom RSVP questions",
              "Co-host collaboration",
              "Gallery and branding controls",
              "Tables and seating plans",
              "Scheduled reminders",
              "12 months of event hosting",
            ].map((benefit) => (
              <li key={benefit}>
                <Icon name="check" />
                {benefit}
              </li>
            ))}
          </ul>
          {paymentsEnabled() ? (
            <Form
              action={buyPremium.bind(null, id)}
              label="Start secure checkout"
            />
          ) : (
            <p>
              Premium will be available after our free launch. You can keep
              creating invitations and wishlists with the free features.
            </p>
          )}
        </section>
        <p>
          <Link href="/payments/result">
            Payment history and pending checkout
          </Link>
        </p>
        <Link href={"/events/" + id}>Back to event</Link>
      </div>
    );
  const [
    { data: tables },
    { data: responses },
    { data: seats },
    { data: members },
    { data: jobs },
  ] = await Promise.all([
    client.from("event_tables").select("*").eq("event_id", id).order("label"),
    client
      .from("rsvps")
      .select("id,name,members,attending")
      .eq("event_id", id)
      .eq("attending", true),
    client.from("seats").select("*"),
    client.from("event_members").select("user_id").eq("event_id", id),
    client
      .from("outbox")
      .select("id,status,due_at")
      .eq("event_id", id)
      .eq("kind", "reminder"),
  ]);
  const localSeats =
    seats?.filter((s) => tables?.some((t) => t.id === s.table_id)) ?? [];
  return (
    <>
      <PageIntro
        eyebrow="YOUR EVENT PASS"
        title={e.title + ": Premium tools"}
        icon="calendar"
      />
      <p>
        Active until {new Date(e.premium_until).toLocaleDateString("en-PH")}.
      </p>
      <Link href={"/events/" + id}>Back to event</Link>
      <Form
        action={premiumSettings.bind(null, id, e.revision)}
        label="Save Premium settings"
      >
        <label>
          Custom RSVP questions, one per line
          <textarea
            name="questions"
            defaultValue={(e.custom_questions as string[]).join("\n")}
            maxLength={3000}
          />
        </label>
        <label>
          <input
            type="checkbox"
            name="hide_branding"
            defaultChecked={e.hide_branding}
          />
          Hide app branding
        </label>
      </Form>
      <h2>Gallery</h2>
      <Form action={uploadMedia.bind(null, id)} label="Add gallery photo">
        <input type="hidden" name="purpose" value="gallery" />
        <input type="hidden" name="position" value="centre" />
        <div className="wf-field">
          Photo
          <FileField
            name="image"
            accept="image/jpeg,image/png,image/webp"
            required
            label={"Photo"}
          />
        </div>
      </Form>
      <h2>Co-hosts</h2>
      <p>
        Co-hosts can edit the event and guest planning. Gift reservation details
        remain private. Current co-hosts: {members?.length ?? 0}.
      </p>
      <Form action={cohost.bind(null, id)} label="Update co-host">
        <label>
          Existing host account email
          <input name="email" type="email" required />
        </label>
        <Select
          name="operation"
          label={"Co-host action"}
          options={[
            { value: "add", label: "Add" },
            { value: "remove", label: "Remove" },
          ]}
        />
      </Form>
      <h2>Tables and chairs</h2>
      <Form action={publishSeats.bind(null, id)} label="Save seat visibility">
        <label>
          <input
            type="checkbox"
            name="publish"
            defaultChecked={e.seating_published}
          />
          Publish personal assignments to guests
        </label>
      </Form>
      <p>
        {tables?.length ?? 0} tables ·{" "}
        {tables?.reduce((n, t) => n + t.capacity, 0) ?? 0} chairs ·{" "}
        {localSeats.length} assigned. Coordinates are editable without dragging.
      </p>
      <Form action={table.bind(null, id, null)} label="Add table">
        <TableFields />
      </Form>
      <FloorPlan
        key={e.layout_revision}
        eventId={id}
        revision={e.layout_revision}
        tables={tables ?? []}
      />
      {tables?.map((t) => (
        <article key={t.id}>
          <h3>{t.label}</h3>
          <Form action={table.bind(null, id, t.id)} label="Update table">
            <TableFields value={t} />
          </Form>
          <Form
            action={removeTable.bind(null, t.id)}
            label="Remove table and assignments"
          />
          {localSeats
            .filter((s) => s.table_id === t.id)
            .sort((a, b) => a.seat_number - b.seat_number)
            .map((s) => (
              <div key={s.id}>
                Chair {s.seat_number}:{" "}
                {(
                  responses?.find((r) => r.id === s.rsvp_id)?.members as
                    string[] | undefined
                )?.[s.member_index] ?? "Guest response changed"}
                <Form
                  action={removeSeat.bind(null, s.id)}
                  label="Release seat"
                />
              </div>
            ))}
        </article>
      ))}
      <Form action={assignSeat} label="Assign guest">
        <div className="wf-field">
          Table
          <Select
            name="tid"
            label="Table"
            required
            options={
              tables?.map((t) => ({ value: t.id, label: t.label })) ?? []
            }
          />
        </div>
        <div className="wf-field">
          RSVP household
          <Select
            name="rid"
            label="RSVP household"
            required
            options={
              responses?.map((r) => ({
                value: r.id,
                label: `${r.name}: ${(r.members as string[]).map((m, i) => `${i}: ${m}`).join(", ")}`,
              })) ?? []
            }
          />
        </div>
        <label>
          Guest index (shown beside their name)
          <input name="member" type="number" min="0" required />
        </label>
        <label>
          Chair number
          <input name="seat" type="number" min="1" required />
        </label>
      </Form>
      <p>
        <Link href={"/events/" + id + "/seating"}>Printable seating chart</Link>
      </p>
      <h2>Schedule a reminder</h2>
      {jobs?.map((j) => (
        <article key={j.id}>
          {j.due_at} · {j.status}
          {j.status === "pending" && (
            <Form
              action={cancelReminder.bind(null, j.id)}
              label="Cancel reminder"
            />
          )}
        </article>
      ))}
      <Form action={reminder.bind(null, id)} label="Schedule email">
        <input type="hidden" name="request_id" value={randomUUID()} />
        <label>
          Recipient email
          <input type="email" name="email" required />
        </label>
        <label>
          Message
          <textarea name="message" required maxLength={2000} />
        </label>
        <div className="wf-field">
          Send at (Philippine time)
          <DateTimeField
            name="due"
            required
            label={"Send at (Philippine time)"}
          />
        </div>
        <label>
          <input type="checkbox" name="consent" required />I have permission to
          email this recipient.
        </label>
      </Form>
    </>
  );
}

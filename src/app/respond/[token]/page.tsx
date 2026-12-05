import { Select } from "@/components/controls/select";
import { PageIntro } from "@/components/page-intro";
import { attachResponseRecovery } from "@/app/recover/actions";
import { Form } from "@/app/forms";
import { editResponse, rotateResponse } from "@/app/guest-actions";
import { service } from "@/server/service";
import { digest, validToken } from "@/server/credentials";
export const dynamic = "force-dynamic";
export default async function Respond({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!validToken(token)) return <p>Response unavailable.</p>;
  const c = service();
  const { data: r } = await c
    .from("rsvps")
    .select("id,event_id,attending,members")
    .eq("token_hash", digest(token))
    .single();
  if (!r) return <p>Response unavailable.</p>;
  const { data: e } = await c
    .from("events")
    .select("expires_at,deleted_at,seating_published")
    .eq("id", r.event_id)
    .single();
  if (!e || e.deleted_at || new Date(e.expires_at) <= new Date())
    return <p>Response unavailable.</p>;
  const { data: seats } = await c
    .from("seats")
    .select("member_index,seat_number,event_tables!inner(label)")
    .eq("rsvp_id", r.id);
  return (
    <>
      <PageIntro eyebrow="YOUR REPLY" title="Edit your RSVP" icon="envelope" />
      <p>
        This link is private. Changing names or attendance clears previous seat
        assignments.
      </p>
      <Form action={editResponse.bind(null, token)} label="Update response">
        <div className="wf-field">
          Attending
          <Select
            name="attending"
            defaultValue={r.attending ? "yes" : "no"}
            label={"Attending"}
            options={[
              { value: "yes", label: "Going" },
              { value: "no", label: "Not attending" },
            ]}
          />
        </div>
        <label>
          Names of everyone attending (one per line)
          <textarea
            name="members"
            maxLength={2500}
            defaultValue={(r.members as string[]).join("\n")}
          />
        </label>
      </Form>
      <Form
        action={attachResponseRecovery.bind(null, token)}
        label="Save optional RSVP recovery email"
      >
        <label>
          Email
          <input name="email" type="email" required />
        </label>
      </Form>
      <Form
        action={rotateResponse.bind(null, token)}
        label="Revoke this RSVP link and replace it"
      />
      <h2>Your seats</h2>
      {e.seating_published &&
        seats?.map((s, i) => (
          <p key={i}>
            {r.members[s.member_index]}:{" "}
            {String((s.event_tables as unknown as { label: string }).label)},
            chair {s.seat_number}
          </p>
        ))}
    </>
  );
}

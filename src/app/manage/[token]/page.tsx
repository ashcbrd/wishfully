import { PageIntro } from "@/components/page-intro";
import { service } from "@/server/service";
import { validToken, digest } from "@/server/credentials";
import { Form } from "../../forms";
import { manage } from "../../actions";
import { attachRecovery } from "../../recover/actions";
import { rotateReservation } from "../../guest-actions";
export const dynamic = "force-dynamic";
export default async function Manage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!validToken(token)) return <p>Reservation unavailable.</p>;
  const c = service();
  const { data: reservation } = await c
    .from("reservations")
    .select("status,quantity,item_id")
    .eq("token_hash", digest(token))
    .maybeSingle();
  if (!reservation)
    return <p>Reservation unavailable. The link may have been revoked.</p>;
  const { data: gift } = await c
    .from("items")
    .select("name,event_id")
    .eq("id", reservation.item_id)
    .single();
  const { data: event } = await c
    .from("events")
    .select("expires_at")
    .eq("id", gift?.event_id ?? "")
    .single();
  if (
    !event ||
    new Date(event.expires_at).getTime() + 30 * 86400000 <= new Date().getTime()
  )
    return <p>Reservation retention has ended.</p>;
  return (
    <>
      <PageIntro
        eyebrow="YOUR GIFT"
        title="Manage your gift reservation"
        icon="gift"
      />
      <p>
        {gift?.name} · {reservation.quantity} · {reservation.status}
      </p>
      <p>
        If you marked an item as purchased by mistake, correct it to reserved
        before canceling.
      </p>
      <p>
        This private link authorizes changes to one reservation. Anyone with the
        link can use it.
      </p>
      <Form action={manage.bind(null, token)} label="Confirm change">
        <label>
          Action
          <select name="state">
            <option value="purchased">I purchased this gift</option>
            <option value="reserved">Correct status to reserved</option>
            <option value="canceled">
              Cancel reservation and release gift
            </option>
          </select>
        </label>
      </Form>
      <Form
        action={attachRecovery.bind(null, token)}
        label="Save recovery email"
      >
        <label>
          Optional recovery email
          <input type="email" name="email" required maxLength={254} />
        </label>
      </Form>
      <Form
        action={rotateReservation.bind(null, token)}
        label="Revoke this link and create replacement"
      />
      <p>Canceling here does not cancel or refund a retailer purchase.</p>
    </>
  );
}

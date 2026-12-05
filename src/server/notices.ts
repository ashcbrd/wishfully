import "server-only";
import { service } from "./service";
import { emailEnabled, origin } from "./config";
import { enqueueEmail } from "./email";
export async function queueNotices() {
  if (!emailEnabled()) return;
  const c = service();
  const { data: events, error } = await c.rpc("notice_candidates");
  if (error) throw error;
  for (const e of events ?? [])
    await enqueueEmail(
      e.email,
      "Event hosting notice",
      `${e.title}\nHosting ends ${e.expires_at}. Data is removed after the 30-day grace period. Export or manage your event: ${origin()}/events/${e.event_id}`,
      e.dedupe,
      e.event_id,
    );
  const { data: payments, error: paymentError } =
    await c.rpc("receipt_candidates");
  if (paymentError) throw paymentError;
  for (const p of payments ?? [])
    await enqueueEmail(
      p.email,
      "Premium event payment confirmed",
      `Payment reference: ${p.id}\nAmount: PHP ${(p.amount / 100).toFixed(2)}\nPaid: ${p.paid_at}\nYour event pass lasts 12 calendar months from payment, with no automatic renewal. History: ${origin()}/payments/result`,
      "receipt:" + p.id,
      p.event_id ?? undefined,
    );
}

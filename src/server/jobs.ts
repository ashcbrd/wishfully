import { mediaStorage } from "@/server/media";
import "server-only";
import { eventsEnabled } from "@/domain/launch";
import { cleanupFreeWishlists } from "./free-wishlist-maintenance";
import { queueNotices } from "./notices";
import { z } from "zod";
import { service } from "./service";
import { decrypt } from "./credentials";
import { required, emailEnabled } from "./config";
const payload = z.object({
  to: z.email(),
  subject: z.string().max(200),
  text: z.string().max(20000),
});
export async function runJobs() {
  const c = service();
  let sent = 0,
    failed = 0;
  if (eventsEnabled && emailEnabled()) {
    await deliverPendingEmails();
    async function deliverPendingEmails() {
      await queueNotices();
      await c
        .from("outbox")
        .update({ status: "failed" })
        .eq("status", "sending")
        .gte("attempts", 5)
        .lt("lease_until", new Date().toISOString());
      const { data: rows, error } = await c.rpc("claim_outbox", {
        batch_size: 25,
      });
      if (error) throw error;
      for (const row of rows ?? []) {
        try {
          // Provider idempotency expires after 24 h. Do not automatically resend uncertain old deliveries.
          if (
            row.attempts > 1 &&
            Date.now() - new Date(row.first_attempt_at).getTime() > 23 * 3600000
          )
            throw new Error("Manual review required");
          const body = payload.parse(
            JSON.parse(decrypt(row.encrypted_payload)),
          );
          const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: "Bearer " + required("RESEND_API_KEY"),
              "Content-Type": "application/json",
              "Idempotency-Key": row.id,
            },
            body: JSON.stringify({ ...body, from: required("EMAIL_FROM") }),
            signal: AbortSignal.timeout(15000),
          });
          if (!response.ok) throw new Error("Email provider failure");
          const { error: saveError } = await c
            .from("outbox")
            .update({
              status: "sent",
              sent_at: new Date().toISOString(),
              encrypted_payload: "",
              lease_until: null,
            })
            .eq("id", row.id)
            .eq("attempts", row.attempts);
          if (saveError) throw saveError;
          sent++;
        } catch {
          await c
            .from("outbox")
            .update({
              status:
                row.attempts >= 5 ||
                Date.now() - new Date(row.first_attempt_at).getTime() >
                  23 * 3600000
                  ? "failed"
                  : "pending",
              due_at: new Date(
                Date.now() + Math.min(60, 2 ** row.attempts) * 60000,
              ).toISOString(),
              lease_until: null,
            })
            .eq("id", row.id)
            .eq("attempts", row.attempts);
          failed++;
        }
      }
    }
  }
  await c.rpc("cleanup_metrics");
  const { data: deleted, error } = await c.rpc("cleanup_expired");
  if (error) throw error;
  await c
    .from("media")
    .update({ event_id: null })
    .eq("ready", false)
    .lt("created_at", new Date(Date.now() - 3600000).toISOString());
  const { data: deletions } = await c
    .from("account_deletions")
    .select("user_id")
    .lt("requested_at", new Date(Date.now() - 30 * 86400000).toISOString())
    .limit(25);
  for (const account of deletions ?? []) {
    const { count } = await c
      .from("events")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", account.user_id);
    if (count === 0) {
      const { error: ledgerError } = await c
        .from("account_tombstones")
        .upsert({ user_id: account.user_id });
      if (ledgerError) throw ledgerError;
      const { error: accountError } = await c.auth.admin.deleteUser(
        account.user_id,
      );
      if (accountError)
        console.warn(JSON.stringify({ event: "account_cleanup_failed" }));
    }
  }
  const { data: orphans } = await c
    .from("media")
    .select("id,path")
    .is("event_id", null)
    .limit(100);
  for (const m of orphans ?? []) {
    const { error: removeError } = await mediaStorage()
      .from("event-media")
      .remove([m.path]);
    if (!removeError) await c.from("media").delete().eq("id", m.id);
  }
  const freeWishlistsDeleted = await cleanupFreeWishlists();
  const { error: heartbeatError } = await c
    .from("job_health")
    .upsert({ name: "maintenance", last_success: new Date().toISOString() });
  if (heartbeatError) throw heartbeatError;
  return { sent, failed, deleted, freeWishlistsDeleted };
}

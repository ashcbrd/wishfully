import "server-only";
import { encrypt } from "./credentials";
import { service } from "./service";
import { emailEnabled } from "./config";
export async function enqueueEmail(
  to: string,
  subject: string,
  text: string,
  dedupe: string,
  eventId?: string,
  dueAt?: string,
  kind: "system" | "reminder" = "system",
) {
  if (!emailEnabled()) throw new Error("Email unavailable");
  const { error } = await service()
    .from("outbox")
    .upsert(
      {
        kind,
        event_id: eventId ?? null,
        encrypted_payload: encrypt(JSON.stringify({ to, subject, text })),
        dedupe,
        due_at: dueAt ?? new Date().toISOString(),
      },
      { onConflict: "dedupe", ignoreDuplicates: true },
    );
  if (error) throw error;
}

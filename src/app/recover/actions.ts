"use server";
import { requireEvents } from "@/server/launch";
import { z } from "zod";
import { service, limit } from "@/server/service";
import {
  digest,
  encrypt,
  decrypt,
  validToken,
  emailDigest,
} from "@/server/credentials";
import { enqueueEmail } from "@/server/email";
import { emailEnabled, origin } from "@/server/config";
import { attempt, field } from "@/server/result";
import type { Result } from "../forms";
const emailSchema = z
  .email()
  .max(254)
  .transform((v) => v.trim().toLowerCase());
async function attach(
  secret: string,
  f: FormData,
  kind: "reservation" | "rsvp",
) {
  return attempt(async () => {
    await limit("attach-recovery", 5);
    if (!emailEnabled())
      return {
        error: "Email recovery is not configured yet. Save your private link.",
      };
    if (!validToken(secret)) throw new Error("Invalid token");
    const email = emailSchema.parse(field(f, "email"));
    const { error } = await service().rpc(
      kind === "reservation" ? "save_recovery" : "save_response_recovery",
      {
        credential: digest(secret),
        email_address: emailDigest(email),
        ciphertext: encrypt(JSON.stringify({ email, secret })),
      },
    );
    if (error) throw error;
    return {
      success: "Recovery email saved privately. The host cannot read it.",
    };
  });
}
export async function requestRecovery(_: Result, f: FormData) {
  requireEvents();
  return attempt(async () => {
    await limit("recover", 5);
    if (!emailEnabled())
      return {
        error:
          "Email recovery is not configured yet. Use your saved private link or original browser.",
      };
    const email = emailSchema.parse(field(f, "email"));
    const records = [];
    for (const kind of ["reservation", "rsvp"] as const) {
      const { data, error } = await service().rpc(
        kind === "reservation"
          ? "recovery_records"
          : "response_recovery_records",
        { email_digest: emailDigest(email) },
      );
      if (error) throw error;
      for (const row of data ?? []) records.push({ ...row, kind });
    }
    for (const row of records) {
      if (!row.recovery_token_encrypted) continue;
      const payload = z
        .object({
          email: z.email(),
          secret: z.string().regex(/^[a-f0-9]{64}$/),
        })
        .parse(JSON.parse(decrypt(row.recovery_token_encrypted)));
      if (payload.email !== email) continue;
      await enqueueEmail(
        email,
        "Your private gift management link",
        "Manage your gift reservation: " +
          origin() +
          (row.kind === "rsvp" ? "/respond/" : "/manage/") +
          payload.secret +
          "\nKeep this link private. Anyone holding it can change this reservation.",
        "recovery:" + row.id + ":" + Math.floor(Date.now() / 3600000),
      );
    }
    return {
      success:
        "If this address was saved for a reservation, a recovery email will be sent. Check your inbox.",
    };
  });
}

export async function attachRecovery(secret: string, _: Result, f: FormData) {
  requireEvents();
  return attach(secret, f, "reservation");
}
export async function attachResponseRecovery(
  secret: string,
  _: Result,
  f: FormData,
) {
  requireEvents();
  return attach(secret, f, "rsvp");
}

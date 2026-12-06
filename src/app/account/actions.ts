"use server";
import { requireEvents } from "@/server/launch";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { host } from "@/lib/supabase";
import { attempt, field } from "@/server/result";
import type { Result } from "../forms";
export async function requestDeletion(_: Result, f: FormData) {
  return attempt(async () => {
    if (field(f, "confirmation") !== "DELETE MY ACCOUNT")
      return { error: "Type DELETE MY ACCOUNT." };
    const { client } = await host();
    const { error } = await client.rpc("request_account_delete");
    if (error) throw error;
    revalidatePath("/account");
    revalidatePath("/wishlists", "layout");
    return {
      success:
        "Account deletion requested. Saved wishlists and events are hidden; deletion runs after 30 days. You can cancel within that period. Wishlist expiry still applies.",
    };
  });
}
export async function cancelDeletion() {
  return attempt(async () => {
    const { client } = await host();
    const { error } = await client.rpc("cancel_account_delete");
    if (error) throw error;
    revalidatePath("/account");
    revalidatePath("/wishlists", "layout");
    return {
      success:
        "Account deletion canceled. Unexpired wishlists are available again. Restored events remain unpublished.",
    };
  });
}
export async function restoreEvent(id: string) {
  requireEvents();
  return attempt(async () => {
    const { client } = await host();
    const { error } = await client.rpc("restore_event", { eid: id });
    if (error) throw error;
    revalidatePath("/account");
    revalidatePath("/dashboard");
    return {
      success:
        "Event restored as unpublished. Its original expiration still applies.",
    };
  });
}
export type Enrollment = Result & { factor?: string; qr?: string };
export async function enrollMfa(): Promise<Enrollment> {
  return attempt(async () => {
    const { client } = await host();
    const { data: list } = await client.auth.mfa.listFactors();
    for (const f of list?.all ?? [])
      if (f.status === "unverified")
        await client.auth.mfa.unenroll({ factorId: f.id });
    const { data, error } = await client.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "Wishlist authenticator",
    });
    if (error || !data) throw new Error("Unable to enroll");
    return {
      success:
        "Scan this QR code with your authenticator, then verify its code.",
      factor: data.id,
      qr: data.totp.qr_code,
    };
  });
}
export async function verifyMfa(factor: string, _: Result, f: FormData) {
  return attempt(async () => {
    z.uuid().parse(factor);
    const code = z
      .string()
      .regex(/^\d{6}$/)
      .parse(field(f, "code"));
    const { client } = await host();
    const { error } = await client.auth.mfa.challengeAndVerify({
      factorId: factor,
      code,
    });
    if (error) return { error: "Invalid or expired authenticator code." };
    revalidatePath("/account");
    return { success: "Authenticator verified for this session." };
  });
}
export async function removeMfa(factor: string) {
  return attempt(async () => {
    const { client } = await host();
    const { error } = await client.auth.mfa.unenroll({
      factorId: z.uuid().parse(factor),
    });
    if (error) throw error;
    revalidatePath("/account");
    return { success: "Authenticator removed." };
  });
}

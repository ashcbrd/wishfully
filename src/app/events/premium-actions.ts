"use server";
import { requireEvents } from "@/server/launch";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { host } from "@/lib/supabase";
import { service, limit } from "@/server/service";
import { attempt, field } from "@/server/result";
import { enqueueEmail } from "@/server/email";
import { createCheckout, reconcilePayment } from "@/server/payments";
import { origin } from "@/server/config";
import type { Result } from "../forms";
export async function buyPremium(id: string) {
  requireEvents();
  return attempt(async () => {
    await limit("checkout", 5);
    const { client, user } = await host();
    const { data: e } = await client
      .from("events")
      .select("owner_id,premium_until,status,deleted_at,expires_at")
      .eq("id", id)
      .single();
    if (
      !e ||
      e.owner_id !== user.id ||
      e.deleted_at ||
      e.status === "canceled" ||
      (e.premium_until && new Date(e.premium_until) > new Date()) ||
      (e.expires_at &&
        new Date(e.expires_at).getTime() + 30 * 86400000 <= Date.now())
    )
      throw new Error("Unavailable");
    return {
      success:
        "Continue to secure Maya checkout. Payment options depend on merchant activation.",
      link: await createCheckout(id, user.id),
    };
  });
}
export async function verifyPayment(paymentId: string) {
  requireEvents();
  return attempt(async () => {
    await limit("verify-payment", 20);
    const { user } = await host();
    const { data: p } = await service()
      .from("payments")
      .select("owner_id")
      .eq("id", paymentId)
      .single();
    if (!p || p.owner_id !== user.id) throw new Error("Unavailable");
    await reconcilePayment(paymentId);
    revalidatePath("/events");
    revalidatePath("/payments/result");
    return { success: "Payment checked against the provider." };
  });
}
export async function premiumSettings(
  id: string,
  revision: number,
  _: Result,
  f: FormData,
) {
  requireEvents();
  return attempt(async () => {
    const questions = z
      .array(z.string().trim().min(1).max(300))
      .max(10)
      .parse(
        field(f, "questions")
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
      );
    const { client } = await host();
    const { error } = await client.rpc("update_event", {
      eid: id,
      expected_revision: revision,
      patch: {
        custom_questions: questions,
        hide_branding: f.get("hide_branding") === "on",
      },
    });
    if (error) throw error;
    revalidatePath("/events/" + id);
    return { success: "Premium settings saved." };
  });
}
export async function cohost(id: string, _: Result, f: FormData) {
  requireEvents();
  return attempt(async () => {
    const email = z.email().max(254).parse(field(f, "email"));
    const { client } = await host();
    const { error } = await client.rpc("set_cohost", {
      eid: id,
      member_email: email,
      remove_member: field(f, "operation") === "remove",
    });
    if (error)
      return {
        error:
          "Unable to update co-host. Check the account, Premium access and five-person limit.",
      };
    revalidatePath("/events/" + id);
    return { success: "Co-host access updated." };
  });
}
export async function table(
  id: string,
  tid: string | null,
  _: Result,
  f: FormData,
) {
  requireEvents();
  return attempt(async () => {
    const p = z
      .object({
        label: z.string().trim().min(1).max(80),
        capacity: z.coerce.number().int().min(1).max(100),
        shape: z.enum(["round", "rectangle"]),
        x: z.coerce.number().int().min(-10000).max(10000),
        y: z.coerce.number().int().min(-10000).max(10000),
      })
      .parse(Object.fromEntries(f));
    const { client } = await host();
    const { error } = await client.rpc("set_table", {
      eid: id,
      tid,
      table_label: p.label,
      seats_count: p.capacity,
      table_shape: p.shape,
      pos_x: p.x,
      pos_y: p.y,
    });
    if (error)
      return {
        error:
          "Table not saved. Check capacity, occupied seats and Premium access.",
      };
    revalidatePath("/events/" + id);
    return { success: "Table saved." };
  });
}
export async function removeTable(id: string) {
  requireEvents();
  return attempt(async () => {
    const { client } = await host();
    const { error } = await client.rpc("remove_table", { tid: id });
    if (error) throw error;
    revalidatePath("/events");
    return { success: "Table and its seat assignments removed." };
  });
}
export async function assignSeat(_: Result, f: FormData) {
  requireEvents();
  return attempt(async () => {
    const p = z
      .object({
        tid: z.uuid(),
        rid: z.uuid(),
        member: z.coerce.number().int().min(0),
        seat: z.coerce.number().int().min(1),
      })
      .parse(Object.fromEntries(f));
    const { client } = await host();
    const { error } = await client.rpc("assign_seat", {
      tid: p.tid,
      rid: p.rid,
      member_no: p.member,
      seat_no: p.seat,
    });
    if (error)
      return { error: "Seat unavailable or guest assignment invalid." };
    revalidatePath("/events");
    return { success: "Guest assigned." };
  });
}
export async function removeSeat(id: string) {
  requireEvents();
  return attempt(async () => {
    const { client } = await host();
    const { error } = await client.rpc("remove_seat", { sid: id });
    if (error) throw error;
    revalidatePath("/events");
    return { success: "Seat released." };
  });
}
export async function reminder(id: string, _: Result, f: FormData) {
  requireEvents();
  return attempt(async () => {
    await limit("reminder", 10);
    const { client, user } = await host();
    const { data: allowed } = await client.rpc("premium_manage", { eid: id });
    if (!allowed) throw new Error("Premium required");
    const p = z
      .object({
        email: z.email().max(254),
        message: z.string().trim().min(1).max(2000),
        due: z.string().min(1),
      })
      .parse(Object.fromEntries(f));
    const due = new Date(p.due + "+08:00");
    if (
      due.getTime() < Date.now() ||
      due.getTime() > Date.now() + 90 * 86400000
    )
      throw new Error("Choose a date in the next 90 days");
    if (f.get("consent") !== "on")
      throw new Error("Recipient permission required");
    await enqueueEmail(
      p.email,
      "Event reminder",
      p.message + "\nSent by an event host through " + origin(),
      user.id + ":" + id + ":" + field(f, "request_id"),
      id,
      due.toISOString(),
      "reminder",
    );
    return {
      success:
        "Reminder scheduled. You are responsible for permission to contact this recipient.",
    };
  });
}

export async function publishSeats(id: string, _: Result, f: FormData) {
  requireEvents();
  return attempt(async () => {
    const { client } = await host();
    const { error } = await client.rpc("publish_seating", {
      eid: id,
      published: f.get("publish") === "on",
    });
    if (error) throw error;
    revalidatePath("/events/" + id);
    return { success: "Personal seat visibility updated." };
  });
}
export async function cancelReminder(job: string) {
  requireEvents();
  return attempt(async () => {
    const { client } = await host();
    const { error } = await client.rpc("cancel_reminder", { job });
    if (error) return { error: "Reminder unavailable or already dispatched." };
    revalidatePath("/events");
    return { success: "Reminder canceled." };
  });
}
export async function saveLayout(
  id: string,
  revision: number,
  _: Result,
  f: FormData,
) {
  requireEvents();
  return attempt(async () => {
    const positions = z
      .array(
        z.object({
          id: z.uuid(),
          x: z.number().int().min(0).max(900),
          y: z.number().int().min(0).max(850),
        }),
      )
      .max(100)
      .parse(JSON.parse(field(f, "positions")));
    const { client } = await host();
    const { error } = await client.rpc("save_layout", {
      eid: id,
      expected_revision: revision,
      positions,
    });
    if (error)
      return {
        error: "Layout not saved. Refresh if another planner changed it.",
      };
    revalidatePath("/events/" + id);
    return { success: "Floor plan saved." };
  });
}
export async function acknowledgeSeating(id: string) {
  requireEvents();
  return attempt(async () => {
    const { client } = await host();
    const { error } = await client.rpc("acknowledge_seating", { rid: id });
    if (error) throw error;
    revalidatePath("/events");
    return { success: "Seating change acknowledged." };
  });
}

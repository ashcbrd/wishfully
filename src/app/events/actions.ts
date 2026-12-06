"use server";
import { requireEvents } from "@/server/launch";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { host } from "@/lib/supabase";
import { eventInput, appearanceInput } from "@/domain/validation";
import { attempt, field } from "@/server/result";
import { token, digest } from "@/server/credentials";
import type { Result } from "../forms";
export async function editEvent(
  id: string,
  revision: number,
  _: Result,
  f: FormData,
) {
  requireEvents();
  return attempt(async () => {
    const p = eventInput.parse({
      title: field(f, "title"),
      starts_at: new Date(field(f, "starts_at") + "+08:00").toISOString(),
      location: field(f, "location"),
      message: field(f, "message"),
      motif: field(f, "motif"),
      minimum: field(f, "minimum"),
      maximum: field(f, "maximum"),
      has_wishlist: f.get("has_wishlist") === "on",
    });
    const settings = z
      .object({
        access_mode: z.enum(["unlisted", "invite_only"]),
        party_limit: z.coerce.number().int().min(1).max(20),
        template: z.enum(["classic-v1", "minimal-v1", "celebration-v1"]),
        accent: z.string().regex(/^#[\da-fA-F]{6}$/),
      })
      .parse(Object.fromEntries(f));
    const { client } = await host();
    const { error } = await client.rpc("update_event", {
      eid: id,
      expected_revision: revision,
      patch: {
        ...p,
        ...settings,
        ...appearanceInput.parse({
          ...Object.fromEntries(f),
          children_welcome: f.get("children_welcome") === "on",
        }),
        rsvp_deadline: field(f, "rsvp_deadline")
          ? new Date(field(f, "rsvp_deadline") + "+08:00").toISOString()
          : null,
        gifting_deadline: field(f, "gifting_deadline")
          ? new Date(field(f, "gifting_deadline") + "+08:00").toISOString()
          : null,
      },
    });
    if (error)
      return {
        error:
          "Save failed. The event may have changed. Refresh and check its state.",
      };
    revalidatePath("/events/" + id);
    return { success: "Event saved." };
  });
}
export async function hideGift(id: string, _: Result, f: FormData) {
  requireEvents();
  return attempt(async () => {
    const { client } = await host();
    const { error } = await client.rpc("update_item", {
      gift: id,
      patch: { hidden: field(f, "hidden") === "true" },
    });
    if (error) throw error;
    revalidatePath("/events");
    return {
      success: "Gift visibility updated. Existing commitments are preserved.",
    };
  });
}
export async function household(eventId: string, _: Result, f: FormData) {
  requireEvents();
  return attempt(async () => {
    const p = z
      .object({
        label: z.string().trim().min(1).max(120),
        capacity: z.coerce.number().int().min(1).max(20),
      })
      .parse(Object.fromEntries(f));
    const credential = token();
    const { client } = await host();
    const { data: event } = await client
      .from("events")
      .select("slug,invitation_slug,has_wishlist")
      .eq("id", eventId)
      .single();
    if (!event) throw new Error("Unavailable");
    const includeWishlist =
      event.has_wishlist && field(f, "view") === "wishlist";
    const { error } = await client.rpc("create_household", {
      eid: eventId,
      label_text: p.label,
      capacity: p.capacity,
      digest: digest(credential),
    });
    if (error) throw error;
    revalidatePath("/events/" + eventId);
    return {
      success:
        "Save this household invitation link. It grants access to this household.",
      link:
        (includeWishlist ? "/w/" + event.slug : "/i/" + event.invitation_slug) +
        "?invite=" +
        credential,
    };
  });
}
export async function revokeHousehold(id: string) {
  requireEvents();
  return attempt(async () => {
    const { client } = await host();
    const { error } = await client.rpc("revoke_household", { hid: id });
    if (error) throw error;
    revalidatePath("/events");
    return { success: "Household link revoked." };
  });
}
export async function deleteEvent(id: string, _: Result, f: FormData) {
  requireEvents();
  return attempt(async () => {
    if (field(f, "confirm") !== "DELETE")
      return { error: "Type DELETE to confirm." };
    const { client } = await host();
    const { error } = await client.rpc("request_event_delete", { eid: id });
    if (error) throw error;
    revalidatePath("/dashboard");
    return {
      success:
        "Event hidden and scheduled for permanent deletion after 30 days.",
    };
  });
}
export async function editGift(id: string, _: Result, f: FormData) {
  requireEvents();
  return attempt(async () => {
    const { itemInput } = await import("@/domain/validation");
    const p = itemInput.parse(Object.fromEntries(f));
    const { client } = await host();
    const { data: i } = await client
      .from("items")
      .select("event_id")
      .eq("id", id)
      .single();
    if (!i) throw new Error("Unavailable");
    const { data: e } = await client
      .from("events")
      .select("first_published_at")
      .eq("id", i.event_id)
      .single();
    if (!e) throw new Error("Unavailable");
    const { error } = await client.rpc("update_item", {
      gift: id,
      patch: e.first_published_at
        ? { price: p.price, description: p.description, notes: p.notes }
        : p,
    });
    if (error) throw error;
    revalidatePath("/events/" + i.event_id);
    return { success: "Gift saved." };
  });
}

export async function offlineResponse(id: string, _: Result, f: FormData) {
  requireEvents();
  return attempt(async () => {
    const { client } = await host();
    const { error } = await client.rpc("offline_rsvp", {
      eid: id,
      hid: field(f, "household") || null,
      guest_name: z.string().trim().min(1).max(120).parse(field(f, "name")),
      going: field(f, "attending") === "yes",
      party: field(f, "members")
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    });
    if (error) throw error;
    revalidatePath("/events/" + id);
    return { success: "Offline response recorded." };
  });
}

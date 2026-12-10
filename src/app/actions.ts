"use server";
import { eventsEnabled } from "@/domain/launch";
import { requireEvents } from "@/server/launch";
import { randomBytes } from "node:crypto";
import { digest } from "@/server/credentials";
import { guestSession, guestCookieName } from "@/server/guest-session";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { origin } from "@/server/config";
import { db, host } from "@/lib/supabase";
import { eventInput, itemInput, appearanceInput } from "@/domain/validation";
import type { Result } from "./forms";
import { field as text, attempt as run } from "@/server/result";
import { service, limit } from "@/server/service";
import { cancelGoogleSignIn } from "@/server/google-auth";
import { finishWishlistSignIn } from "@/server/wishlist-auth";
import { pendingDesignReturn } from "@/server/design-return";
import { pendingWishlistClaim } from "@/server/free-wishlist-browser";
import { authEmail, loginPassword, newPassword } from "@/domain/auth";
export async function login(_: Result, f: FormData) {
  const result = await run(async () => {
    const email = authEmail.safeParse(text(f, "email"));
    const password = loginPassword.safeParse(text(f, "password"));
    if (!email.success || !password.success)
      return { error: "Unable to sign in with those credentials." };
    await limit("auth-password-login", 30, 600);
    const c = await db();
    const { error } = await c.auth.signInWithPassword({
      email: email.data,
      password: password.data,
    });
    if (error) return { error: "Unable to sign in with those credentials." };
    const wishlistSignIn =
      !eventsEnabled ||
      Boolean(await pendingWishlistClaim()) ||
      Boolean(await pendingDesignReturn());
    revalidatePath("/", "layout");
    return {
      success: wishlistSignIn
        ? "Signed in. Open your wishlist to continue."
        : "Signed in. Open My events to continue.",
      ...(wishlistSignIn ? { link: await finishWishlistSignIn() } : {}),
    };
  });
  if (result.link) redirect(result.link);
  return result;
}
export async function signup(_: Result, f: FormData) {
  requireEvents();
  return run(async () => {
    const email = authEmail.safeParse(text(f, "email"));
    const password = newPassword.safeParse(text(f, "password"));
    if (!email.success) return { error: "Enter a valid email address." };
    if (!password.success)
      return { error: "Use a password between 12 and 1,024 characters." };
    await limit("auth-signup", 5);
    const c = await db();
    const { error } = await c.auth.signUp({
      email: email.data,
      password: password.data,
      options: { emailRedirectTo: origin() + "/auth/callback" },
    });
    return error
      ? {
          error:
            "Unable to create an account. Check your details or try again later.",
        }
      : { success: "Check your email to confirm your account, then sign in." };
  });
}
export async function logout() {
  return run(async () => {
    await cancelGoogleSignIn();
    const c = await db();
    const { error } = await c.auth.signOut();
    if (error) throw error;
    revalidatePath("/", "layout");
    return { success: "Signed out." };
  });
}
export async function createEvent(_: Result, f: FormData) {
  requireEvents();
  return run(async () => {
    const parsed = eventInput.safeParse({
      title: text(f, "title"),
      starts_at: new Date(text(f, "starts_at") + "+08:00").toISOString(),
      location: text(f, "location"),
      message: text(f, "message"),
      motif: text(f, "motif"),
      minimum: text(f, "minimum"),
      maximum: text(f, "maximum"),
      has_wishlist: f.get("has_wishlist") === "on",
    });
    if (!parsed.success)
      return { error: "Check the event fields and price range." };
    const { client, user } = await host();
    const appearance = appearanceInput.parse({
      template: text(f, "template"),
      accent: text(f, "accent"),
      font_preset: text(f, "font_preset"),
      host_contact: text(f, "host_contact"),
      children_welcome: f.get("children_welcome") === "on",
    });
    const { data: saved, error } = await client
      .from("events")
      .insert({
        ...appearance,
        ...parsed.data,
        owner_id: user.id,
        slug: randomBytes(18).toString("hex"),
        draft_key: text(f, "draft_key") || null,
      })
      .select("id")
      .single();
    if (error) {
      if (error.code !== "23505" || !text(f, "draft_key")) throw error;
      const { data: prior } = await client
        .from("events")
        .select("id")
        .eq("draft_key", text(f, "draft_key"))
        .eq("owner_id", user.id)
        .maybeSingle();
      if (!prior) throw error;
      return {
        success: "This draft is already saved.",
        link: "/events/" + prior.id,
      };
    }
    revalidatePath("/dashboard");
    if (!saved) throw new Error("Draft save failed");
    return {
      success: "Draft saved. Open your event to review and publish.",
      link: "/events/" + saved.id,
    };
  });
}
export async function addItem(eventId: string, _: Result, f: FormData) {
  requireEvents();
  return run(async () => {
    const p = itemInput.safeParse(Object.fromEntries(f));
    if (!p.success)
      return { error: "Check the gift fields. Product links must use HTTPS." };
    const { client } = await host();
    const { error } = await client
      .from("items")
      .insert({ ...p.data, event_id: eventId });
    if (error)
      return {
        error: "Unable to add gift. Check event access and its price range.",
      };
    revalidatePath("/events/" + eventId);
    return { success: "Gift added." };
  });
}
export async function eventState(eventId: string, _: Result, f: FormData) {
  requireEvents();
  return run(async () => {
    const { client } = await host();
    const { error } = await client.rpc("set_event_state", {
      eid: eventId,
      target: text(f, "state"),
    });
    if (error) return { error: "Unable to change this event’s state." };
    revalidatePath("/events/" + eventId);
    return { success: "Event updated." };
  });
}
export async function reserve(
  slug: string,
  itemId: string,
  token: string,
  invite: string,
  _: Result,
  f: FormData,
) {
  requireEvents();
  return run(async () => {
    await limit("reserve", 240);
    const session = await guestSession();
    const c = service();
    const { error } = await c.rpc("reserve_gift_v2", {
      public_slug: slug,
      invite_digest: invite ? digest(invite) : "",
      gift: itemId,
      units: Number(text(f, "quantity")),
      session_digest: digest(session),
      token_digest: digest(token),
    });
    if (error)
      return {
        error:
          "This gift could not be reserved. It may be taken or the event may be closed.",
      };
    revalidatePath("/w/" + slug);
    return {
      success:
        "Reserved. This does not purchase the item. Keep your management link private.",
      link: "/manage/" + token,
    };
  });
}
export async function manage(token: string, _: Result, f: FormData) {
  requireEvents();
  return run(async () => {
    if (!/^[a-f0-9]{64}$/.test(token))
      return { error: "Invalid management link." };
    await limit("manage", 30);
    const c = service();
    const { error } = await c.rpc("manage_reservation", {
      token_digest: digest(token),
      target: text(f, "state"),
    });
    revalidatePath("/manage/" + token);
    return error
      ? { error: "Reservation unavailable or transition not permitted." }
      : { success: "Reservation updated." };
  });
}
export async function manageOwn(reservationId: string, _: Result, f: FormData) {
  requireEvents();
  return run(async () => {
    const session = (await cookies()).get(guestCookieName())?.value;
    if (!session) return { error: "Use your saved private management link." };
    await limit("manageOwn", 30);
    const c = service();
    const { error } = await c.rpc("manage_own_reservation", {
      session_digest: digest(session),
      reservation_id: reservationId,
      target: text(f, "state"),
    });
    if (error)
      return { error: "Reservation unavailable or transition not permitted." };
    revalidatePath("/reservations");
    return { success: "Reservation updated." };
  });
}

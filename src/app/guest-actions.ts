"use server";
import { requireEvents } from "@/server/launch";
import { guestSession } from "@/server/guest-session";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { service, limit } from "@/server/service";
import { digest, validToken } from "@/server/credentials";
import { attempt, field } from "@/server/result";
import type { Result } from "./forms";
export async function saveResponse(
  slug: string,
  invite: string,
  management: string,
  questions: string[],
  invitationOnly: boolean,
  _: Result,
  f: FormData,
) {
  requireEvents();
  return attempt(async () => {
    await limit("rsvp", 60);
    const name = z.string().trim().min(1).max(120).parse(field(f, "name"));
    const party = field(f, "members")
      .split("\n")
      .map((v) => v.trim())
      .filter(Boolean);
    const session = await guestSession();
    const answers: Record<string, string> = {};
    questions.forEach((question, index) => {
      answers[question] = field(f, "question_" + index).slice(0, 500);
    });
    const { error } = await service().rpc(
      invitationOnly ? "save_invitation_rsvp" : "save_rsvp",
      {
        public_slug: slug,
        invite_digest: invite ? digest(invite) : "",
        session_digest: digest(session),
        management_digest: digest(management),
        guest_name: name,
        going: field(f, "attending") === "yes",
        party,
        response_answers: answers,
      },
    );
    if (error)
      return {
        error:
          "Response not saved. Check your party size, invitation access, and deadline.",
      };
    return {
      success: "RSVP saved. Save the private link to edit your response.",
      link: "/respond/" + management,
    };
  });
}
export async function editResponse(management: string, _: Result, f: FormData) {
  requireEvents();
  return attempt(async () => {
    await limit("edit-rsvp", 60);
    if (!validToken(management)) throw new Error("Invalid token");
    const { error } = await service().rpc("edit_rsvp", {
      management_digest: digest(management),
      going: field(f, "attending") === "yes",
      party: field(f, "members")
        .split("\n")
        .map((v) => v.trim())
        .filter(Boolean),
    });
    if (error)
      return {
        error:
          "Unable to change RSVP. Check the deadline, access and party size.",
      };
    return { success: "Response updated." };
  });
}
export async function reportEvent(eventId: string, _: Result, f: FormData) {
  requireEvents();
  return attempt(async () => {
    await limit("report", 5);
    const reason = z.string().trim().min(1).max(2000).parse(field(f, "reason"));
    const { error } = await service()
      .from("reports")
      .insert({ event_id: eventId, reason });
    if (error) throw error;
    return { success: "Report submitted for review." };
  });
}
export async function rotateReservation(management: string) {
  requireEvents();
  return attempt(async () => {
    await limit("rotate", 10);
    if (!validToken(management)) throw new Error("Invalid token");
    const { token } = await import("@/server/credentials");
    const next = token();
    const { error } = await service().rpc("rotate_reservation", {
      credential: digest(management),
      replacement: digest(next),
    });
    if (error) throw error;
    revalidatePath("/reservations");
    return {
      success:
        "Previous private link revoked. Save the replacement and add recovery email again if desired.",
      link: "/manage/" + next,
    };
  });
}

export async function rotateResponse(management: string) {
  requireEvents();
  return attempt(async () => {
    await limit("rotate-rsvp", 10);
    if (!validToken(management)) throw new Error("Invalid token");
    const { token } = await import("@/server/credentials");
    const next = token();
    const { error } = await service().rpc("rotate_response", {
      credential: digest(management),
      replacement: digest(next),
    });
    if (error) throw error;
    return {
      success: "Previous private RSVP link revoked. Save this replacement.",
      link: "/respond/" + next,
    };
  });
}

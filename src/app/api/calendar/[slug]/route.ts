import { service } from "@/server/service";
import { digest } from "@/server/credentials";
import { calendarEvent } from "@/domain/calendar";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const invite = new URL(request.url).searchParams.get("invite") ?? "";
  const invitationOnly =
    new URL(request.url).searchParams.get("view") === "invitation";
  const { data: e, error } = await service().rpc(
    invitationOnly ? "read_invitation" : "read_event_v2",
    {
      public_slug: slug,
      invite_digest: invite ? digest(invite) : "",
    },
  );
  if (error || !e) return new Response("Unavailable", { status: 404 });
  return new Response(calendarEvent(e), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="invitation.ics"',
      "Cache-Control": "private, no-store",
    },
  });
}

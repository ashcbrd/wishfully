import { host } from "@/lib/supabase";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const { client } = await host();
    const { data: event, error } = await client
      .from("events")
      .select("*")
      .eq("id", id)
      .single();
    if (error || !event) return new Response("Unavailable", { status: 404 });
    const results = await Promise.all([
      client.from("items").select("*").eq("event_id", id),
      client
        .from("rsvps")
        .select(
          "id,name,attending,members,answers,created_at,updated_at,seating_review",
        )
        .eq("event_id", id),
      client
        .from("households")
        .select("id,label,limit_size,revoked")
        .eq("event_id", id),
      client.from("event_tables").select("*").eq("event_id", id),
    ]);
    if (results.some((r) => r.error))
      return new Response("Export temporarily unavailable", { status: 503 });
    const [items, rsvps, households, tables] = results.map((r) => r.data);
    const { data: seats, error: seatError } = await client
      .from("seats")
      .select("table_id,rsvp_id,member_index,seat_number")
      .in(
        "table_id",
        (tables ?? []).map((t) => t.id),
      );
    if (seatError)
      return new Response("Export temporarily unavailable", { status: 503 });
    return Response.json(
      { event, items, rsvps, households, tables, seats },
      {
        headers: {
          "Content-Disposition": 'attachment; filename="event-export.json"',
          "Cache-Control": "private, no-store",
        },
      },
    );
  } catch {
    return new Response("Unauthorized", { status: 401 });
  }
}

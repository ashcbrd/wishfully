import { host } from "@/lib/supabase";
import { service } from "@/server/service";
export async function GET() {
  try {
    const { user } = await host();
    const c = service();
    const { data: events, error } = await c
      .from("events")
      .select("*")
      .eq("owner_id", user.id);
    if (error) throw error;
    const ids = events?.map((e) => e.id) ?? [];
    const [{ data: items }, { data: rsvps }, { data: payments }] =
      await Promise.all([
        c.from("items").select("*").in("event_id", ids),
        c
          .from("rsvps")
          .select("id,event_id,name,attending,members,answers,created_at")
          .in("event_id", ids),
        c
          .from("payments")
          .select("id,amount,currency,status,created_at,paid_at")
          .eq("owner_id", user.id),
      ]);
    return Response.json(
      {
        account: { id: user.id, email: user.email },
        events,
        items,
        rsvps,
        payments,
      },
      {
        headers: {
          "Content-Disposition": 'attachment; filename="host-data.json"',
          "Cache-Control": "private, no-store",
        },
      },
    );
  } catch {
    return new Response("Unauthorized", { status: 401 });
  }
}

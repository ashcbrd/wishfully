import { host } from "@/lib/supabase";
export const dynamic = "force-dynamic";
export default async function Seating({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { client } = await host();
  const { data: e } = await client
    .from("events")
    .select("title")
    .eq("id", id)
    .single();
  if (!e) return <p>Unavailable</p>;
  const [{ data: tables }, { data: seats }, { data: guests }] =
    await Promise.all([
      client.from("event_tables").select("*").eq("event_id", id),
      client.from("seats").select("*"),
      client.from("rsvps").select("id,members").eq("event_id", id),
    ]);
  return (
    <>
      <h1>{e.title}: seating chart</h1>
      <p>
        Print this page using your browser. Guest changes clear their seat
        assignments so the host can reassign them.
      </p>
      {tables?.map((t) => (
        <section key={t.id}>
          <h2>
            {t.label} · {t.capacity} chairs
          </h2>
          <ol>
            {Array.from({ length: t.capacity }, (_, i) => {
              const seat = seats?.find(
                (s) => s.table_id === t.id && s.seat_number === i + 1,
              );
              const guest = guests?.find((g) => g.id === seat?.rsvp_id);
              return (
                <li key={i}>
                  {guest && seat
                    ? (guest.members as string[])[seat.member_index]
                    : "Unassigned"}
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </>
  );
}

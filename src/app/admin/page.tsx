import { admin } from "@/server/admin";
import { service } from "@/server/service";
import { Form } from "../forms";
import { moderate } from "./actions";
export const dynamic = "force-dynamic";
export default async function Admin() {
  try {
    await admin();
  } catch {
    return <p>Administrator access with MFA is required.</p>;
  }
  const c = service();
  const [
    { data: reports },
    { count: failed },
    { data: payments },
    { data: audit },
    { data: metrics },
    { data: health },
    { data: deadletters },
  ] = await Promise.all([
    c
      .from("reports")
      .select("id,event_id,free_wishlist_id,reason,created_at")
      .eq("resolved", false)
      .order("created_at")
      .limit(100),
    c
      .from("outbox")
      .select("id", { count: "exact", head: true })
      .eq("status", "failed"),
    c
      .from("payments")
      .select("id,event_id,status,amount")
      .eq("status", "review")
      .limit(100),
    c
      .from("audit")
      .select("action,resource,created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    c
      .from("daily_metrics")
      .select("day,name,count")
      .order("day", { ascending: false })
      .limit(100),
    c.from("job_health").select("*"),
    c
      .from("outbox")
      .select("id,status,attempts,created_at")
      .eq("status", "failed")
      .limit(100),
  ]);
  return (
    <>
      <h1>Operations</h1>
      <p>
        Failed email jobs: {failed ?? 0}. Inspect delivery failures in the
        provider dashboard without copying private links into logs.
      </p>
      <h2>Maintenance health</h2>
      {health?.map((h) => (
        <p key={h.name}>
          {h.name}: {h.last_success}
        </p>
      ))}
      <h2>Failed delivery references</h2>
      {deadletters?.map((j) => (
        <p key={j.id}>
          {j.id} · attempts {j.attempts} · {j.created_at}
        </p>
      ))}
      <h2>Aggregate usage</h2>
      {metrics?.map((m) => (
        <p key={m.day + m.name}>
          {m.day} · {m.name}: {m.count}
        </p>
      ))}
      <h2>Reports</h2>
      {reports?.map((r) => (
        <article key={r.id}>
          <p>{r.reason}</p>
          <p>
            {r.free_wishlist_id
              ? "Free wishlist: " + r.free_wishlist_id
              : "Event: " + (r.event_id ?? "Deleted")}
          </p>
          <Form action={moderate.bind(null, r.id)} label="Resolve report">
            <label>
              <input type="checkbox" name="block" />
              Block this event or wishlist for abuse
            </label>
          </Form>
        </article>
      ))}
      <h2>Payments needing manual review</h2>
      {payments?.map((p) => (
        <p key={p.id}>
          {p.id} · {p.status} · ₱{p.amount / 100}
        </p>
      ))}
      <h2>Administrative audit</h2>
      {audit?.map((a, i) => (
        <p key={i}>
          {a.created_at} · {a.action} · {a.resource}
        </p>
      ))}
    </>
  );
}

import { cronAuthorized } from "@/server/cron";
import { service } from "@/server/service";
export async function GET(request: Request) {
  if (!cronAuthorized(request))
    return new Response("Unauthorized", { status: 401 });
  const c = service();
  const [{ data: heartbeat, error }, { count: failed }, { count: backlog }] =
    await Promise.all([
      c
        .from("job_health")
        .select("last_success")
        .eq("name", "maintenance")
        .maybeSingle(),
      c
        .from("outbox")
        .select("id", { head: true, count: "exact" })
        .eq("status", "failed"),
      c
        .from("outbox")
        .select("id", { head: true, count: "exact" })
        .eq("status", "pending")
        .lt("due_at", new Date(Date.now() - 3600000).toISOString()),
    ]);
  const healthy =
    !error &&
    heartbeat &&
    Date.now() - new Date(heartbeat.last_success).getTime() < 3600000;
  return Response.json(
    {
      healthy: Boolean(healthy),
      lastSuccessfulMaintenance: heartbeat?.last_success ?? null,
      failedEmailJobs: failed ?? 0,
      overdueEmailJobs: backlog ?? 0,
    },
    { status: healthy ? 200 : 503 },
  );
}

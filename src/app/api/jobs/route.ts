import { cronAuthorized } from "@/server/cron";
import { runJobs } from "@/server/jobs";
import { reconcilePending } from "@/server/payments";
export async function POST(request: Request) {
  if (!cronAuthorized(request))
    return new Response("Unauthorized", { status: 401 });
  try {
    const jobs = await runJobs();
    const payments = await reconcilePending();
    return Response.json({ ...jobs, payments });
  } catch {
    return Response.json(
      { error: "Job failed; retry with the same credentials." },
      { status: 503 },
    );
  }
}

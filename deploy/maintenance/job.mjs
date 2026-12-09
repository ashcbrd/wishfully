export async function runMaintenance({ origin, secret, fetchImpl = fetch }) {
  const target = new URL(origin);
  if (
    target.protocol !== "https:" ||
    target.username ||
    target.password ||
    target.pathname !== "/" ||
    target.search ||
    target.hash ||
    typeof secret !== "string" ||
    secret.length < 32
  )
    throw new Error("Invalid maintenance configuration");

  const signal = AbortSignal.timeout(90_000);
  const options = {
    headers: { Authorization: `Bearer ${secret}` },
    redirect: "error",
    signal,
  };
  const job = await fetchImpl(new URL("/api/jobs", target), {
    ...options,
    method: "POST",
  });
  await job.body?.cancel();
  if (!job.ok) throw new Error("Maintenance request failed");

  const health = await fetchImpl(new URL("/api/health", target), options);
  if (!health.ok) {
    await health.body?.cancel();
    throw new Error("Maintenance health check failed");
  }
  if ((await health.json()).healthy !== true)
    throw new Error("Maintenance heartbeat is stale");
}

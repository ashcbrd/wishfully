export async function checkProduction(env, fetchImpl = fetch) {
  const origin = new URL(env.APP_ORIGIN);
  const backup = new URL(env.BACKUP_ORIGIN);
  for (const target of [origin, backup]) {
    if (
      target.protocol !== "https:" ||
      target.pathname !== "/" ||
      target.username ||
      target.password ||
      target.search ||
      target.hash
    )
      throw new Error("Invalid monitor origin");
  }
  if (
    (env.CRON_SECRET?.length ?? 0) < 32 ||
    !/^[a-f0-9]{64}$/.test(env.BACKUP_MONITOR_TOKEN ?? "")
  )
    throw new Error("Missing monitor credentials");
  const pages = [
    [origin.origin + "/", undefined, "page"],
    [origin.origin + "/api/health", env.CRON_SECRET, "app"],
    [backup.origin + "/health", env.BACKUP_MONITOR_TOKEN, "backup"],
  ];
  for (const [url, secret, kind] of pages) {
    const result = await fetchImpl(url, {
      headers: secret ? { Authorization: "Bearer " + secret } : {},
      redirect: "error",
      signal: AbortSignal.timeout(20_000),
    });
    if (!result.ok) {
      await result.body?.cancel();
      throw new Error(`${kind} check failed`);
    }
    if (kind === "page") {
      const body = await result.text();
      if (!body.toLowerCase().includes("wishfully"))
        throw new Error("Unexpected homepage");
    } else {
      const body = await result.json();
      if (
        body.healthy !== true ||
        (kind === "app" &&
          (body.failedEmailJobs !== 0 || body.overdueEmailJobs !== 0))
      )
        throw new Error(`${kind} check failed`);
    }
  }
}
if (process.argv[1]?.endsWith("/production-health.mjs")) {
  checkProduction(process.env)
    .then(() => {
      if (process.env.ALERT_TEST === "true")
        throw new Error("Intentional alert delivery test");
      console.log("Homepage, maintenance and backup freshness checks passed.");
    })
    .catch(() => {
      console.error(
        process.env.ALERT_TEST === "true"
          ? "TEST ALERT: intentional failure to verify GitHub notification delivery. Production was not modified."
          : "WISHFULLY ALERT: homepage, database/maintenance or backup health check failed. Inspect Railway, Supabase and Cloudflare; rerun this workflow after recovery.",
      );
      process.exitCode = 1;
    });
}

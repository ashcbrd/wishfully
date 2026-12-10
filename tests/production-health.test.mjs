import { test } from "node:test";
import assert from "node:assert/strict";
import { checkProduction } from "../scripts/production-health.mjs";
const env = {
  APP_ORIGIN: "https://wishfully.example",
  BACKUP_ORIGIN: "https://backup.example",
  CRON_SECRET: "c".repeat(64),
  BACKUP_MONITOR_TOKEN: "d".repeat(64),
};
function healthy(url) {
  return url.endsWith("/api/health")
    ? Response.json({ healthy: true, failedEmailJobs: 0, overdueEmailJobs: 0 })
    : url.endsWith("/health")
      ? Response.json({ healthy: true })
      : new Response("Wishfully");
}
test("monitor scopes credentials and checks homepage, jobs and backup age", async () => {
  const calls = [];
  await checkProduction(env, async (url, options) => {
    calls.push({ url, options });
    return healthy(url);
  });
  assert.equal(calls.length, 3);
  assert.deepEqual(calls[0].options.headers, {});
  assert.equal(
    calls[1].options.headers.Authorization,
    "Bearer " + env.CRON_SECRET,
  );
  assert.equal(
    calls[2].options.headers.Authorization,
    "Bearer " + env.BACKUP_MONITOR_TOKEN,
  );
  assert(
    calls.every(
      ({ options }) => options.redirect === "error" && options.signal,
    ),
  );
});
test("outages, stale backups and failed email jobs cause failure alerts", async () => {
  for (const [path, body, status] of [
    ["/", "unrelated page", 200],
    ["/", "offline", 503],
    ["/api/health", { healthy: false }, 200],
    [
      "/api/health",
      { healthy: true, failedEmailJobs: 1, overdueEmailJobs: 0 },
      200,
    ],
    ["/health", { healthy: false }, 503],
  ]) {
    await assert.rejects(
      checkProduction(env, async (url) => {
        if (new URL(url).pathname !== path) return healthy(url);
        return typeof body === "string"
          ? new Response(body, { status })
          : Response.json(body, { status });
      }),
    );
  }
});
test("unsafe destinations and absent credentials fail before any network calls", async () => {
  for (const change of [
    { APP_ORIGIN: "http://wishfully.example" },
    { BACKUP_ORIGIN: "https://user:secret@backup.example" },
    { BACKUP_MONITOR_TOKEN: "" },
  ]) {
    let calls = 0;
    await assert.rejects(
      checkProduction({ ...env, ...change }, async () => {
        calls++;
      }),
    );
    assert.equal(calls, 0);
  }
});

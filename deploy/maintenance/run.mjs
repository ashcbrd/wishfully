import { runMaintenance } from "./job.mjs";

try {
  await runMaintenance({
    origin: process.env.APP_ORIGIN,
    secret: process.env.CRON_SECRET,
  });
  console.log("Maintenance completed and heartbeat verified.");
} catch {
  // Provider errors can contain URLs or credentials. Keep operational logs bounded.
  console.error(
    "Maintenance failed. Check the web service and its configuration.",
  );
  process.exitCode = 1;
}

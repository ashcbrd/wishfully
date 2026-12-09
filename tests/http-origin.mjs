// Keep security probes on loopback even when a separate preview port is used.
const target = new URL(process.env.TEST_APP_ORIGIN ?? "http://127.0.0.1:3000");
if (
  target.protocol !== "http:" ||
  !["127.0.0.1", "localhost"].includes(target.hostname) ||
  target.username ||
  target.password ||
  target.pathname !== "/" ||
  target.search ||
  target.hash
)
  throw new Error("HTTP tests require a local loopback origin");
export const httpOrigin = target.origin;

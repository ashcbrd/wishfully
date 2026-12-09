import { defineConfig, devices } from "@playwright/test";
const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1024 || port > 65535)
  throw new Error("Use an unprivileged local test port");
const serverURL = `http://127.0.0.1:${port}`;
const target = new URL(process.env.PLAYWRIGHT_BASE_URL ?? serverURL);
if (
  !["127.0.0.1", "localhost"].includes(target.hostname) ||
  !["http:", "https:"].includes(target.protocol)
)
  throw new Error("Browser tests require a loopback origin");
const baseURL = target.origin;
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60000,
  use: {
    channel: process.env.PLAYWRIGHT_CHANNEL === "chrome" ? "chrome" : undefined,
    baseURL,
    ignoreHTTPSErrors: target.protocol === "https:",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-chromium", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command:
      process.env.PLAYWRIGHT_PRODUCTION === "1"
        ? "node scripts/start.mjs"
        : "npm run dev",
    url: serverURL,
    reuseExistingServer:
      !process.env.CI && process.env.PLAYWRIGHT_PRODUCTION !== "1",
  },
});

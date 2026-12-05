import { execFileSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
if (existsSync(".env.local"))
  throw new Error(".env.local already exists; refusing to overwrite keys");
const cli = process.env.CI ? "npx" : "supabase";
const args = process.env.CI
  ? ["--yes", "supabase@2.75.0", "status", "-o", "json"]
  : ["status", "-o", "json"];
const status = JSON.parse(
  execFileSync(cli, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }),
);
const config = {
  NEXT_PUBLIC_SUPABASE_URL: status.API_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: status.ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: status.SERVICE_ROLE_KEY,
  APP_ORIGIN: "http://127.0.0.1:3000",
  DATA_ENCRYPTION_KEY: randomBytes(32).toString("base64"),
  CRON_SECRET: randomBytes(32).toString("hex"),
  ENABLE_PREMIUM_CHECKOUT: "false",
  ENABLE_AFFILIATES: "false",
  TEST_DATABASE_IS_DISPOSABLE: "1",
  TEST_DATABASE_URL: "postgresql://postgres:postgres@127.0.0.1:54322/postgres",
};
writeFileSync(
  ".env.local",
  Object.entries(config)
    .map(([k, v]) => k + "=" + v)
    .join("\n") + "\n",
  { mode: 0o600 },
);
console.log(
  "Local keys written to ignored .env.local. No credentials printed.",
);

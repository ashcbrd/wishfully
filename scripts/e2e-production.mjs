// Exercise production HTTPS/origin checks against a disposable local backend.
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync, spawn } from "node:child_process";
import { createServer } from "node:https";
import { request } from "node:http";
import { once } from "node:events";

process.loadEnvFile(".env.local");
if (
  process.env.TEST_DATABASE_IS_DISPOSABLE !== "1" ||
  process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:54321"
)
  throw new Error("Disposable default local backend required");
const port = Number(process.env.PORT ?? 3100);
if (!Number.isInteger(port) || port < 1024 || port > 65534)
  throw new Error("Choose an unprivileged test port with a free adjacent port");
const directory = mkdtempSync(join(tmpdir(), "wishfully-e2e-"));
let proxy, child;
const stop = () => child?.kill("SIGTERM");
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
try {
  const key = join(directory, "key.pem");
  const cert = join(directory, "cert.pem");
  execFileSync(
    "openssl",
    [
      "req",
      "-x509",
      "-newkey",
      "rsa:2048",
      "-nodes",
      "-keyout",
      key,
      "-out",
      cert,
      "-days",
      "1",
      "-subj",
      "/CN=localhost",
      "-addext",
      "subjectAltName=IP:127.0.0.1,DNS:localhost",
    ],
    { stdio: "ignore" },
  );
  proxy = createServer(
    { key: readFileSync(key), cert: readFileSync(cert) },
    (incoming, response) => {
      const upstream = request(
        {
          hostname: "127.0.0.1",
          port,
          path: incoming.url,
          method: incoming.method,
          headers: { ...incoming.headers, "x-forwarded-proto": "https" },
        },
        (result) => {
          response.writeHead(result.statusCode, result.headers);
          result.pipe(response);
        },
      );
      upstream.on("error", () => {
        response.writeHead(502);
        response.end();
      });
      incoming.pipe(upstream);
    },
  );
  proxy.listen(port + 1, "127.0.0.1");
  await once(proxy, "listening");
  const origin = `https://127.0.0.1:${port + 1}`;
  child = spawn(
    process.execPath,
    ["node_modules/@playwright/test/cli.js", "test", ...process.argv.slice(2)],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        PORT: String(port),
        APP_ORIGIN: origin,
        PLAYWRIGHT_BASE_URL: origin,
        PLAYWRIGHT_PRODUCTION: "1",
        TRUST_PROXY: "true",
      },
    },
  );
  const [code] = await once(child, "exit");
  process.exitCode = code ?? 1;
} finally {
  proxy?.close();
  proxy?.closeAllConnections();
  rmSync(directory, { recursive: true, force: true });
  process.off("SIGINT", stop);
  process.off("SIGTERM", stop);
}

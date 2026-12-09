import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
vi.mock("server-only", () => ({}));
import { proxy } from "../src/proxy";

const legacy = "preview.example.test";
function request(path: string, host = legacy, method = "GET") {
  return new NextRequest("https://" + host + path, {
    method,
    headers: { host, "x-forwarded-host": "attacker.example" },
  });
}
beforeEach(() => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("APP_ORIGIN", "https://wishfully.example");
  vi.stubEnv("LEGACY_APP_HOST", legacy);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
});
afterEach(() => vi.unstubAllEnvs());

it("moves old links and login navigation to the canonical cookie origin", async () => {
  for (const method of ["GET", "HEAD"]) {
    const response = await proxy(
      request("/login?returnTo=%2Fwishlists%2Fmine", legacy, method),
    );
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "https://wishfully.example/login?returnTo=%2Fwishlists%2Fmine",
    );
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.headers.get("referrer-policy")).toBe("no-referrer");
    expect(response.headers.get("set-cookie")).toBeNull();
  }
});

it("does not replay writes or credentials across origins", async () => {
  for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
    const response = await proxy(request("/api/jobs", legacy, method));
    expect(response.status).toBe(421);
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  }
});

it("cannot select an external redirect target through the path or forwarded host", async () => {
  for (const path of [
    "//attacker.example/path",
    "/%2F%2Fattacker.example?next=https://attacker.example",
  ]) {
    const response = await proxy(request(path));
    expect(new URL(response.headers.get("location")!).origin).toBe(
      "https://wishfully.example",
    );
  }
  const response = await proxy(request("/", "unconfigured.example"));
  expect(response.headers.get("location")).toBeNull();
});

it("leaves the new origin, local development and unconfigured deployments alone", async () => {
  expect(
    (await proxy(request("/", "wishfully.example"))).headers.get("location"),
  ).toBeNull();
  vi.stubEnv("APP_ORIGIN", "https://" + legacy);
  expect((await proxy(request("/"))).headers.get("location")).toBeNull();
  vi.stubEnv("APP_ORIGIN", "https://wishfully.example");
  vi.stubEnv("LEGACY_APP_HOST", "");
  expect((await proxy(request("/"))).headers.get("location")).toBeNull();
  vi.stubEnv("LEGACY_APP_HOST", legacy);
  vi.stubEnv("NODE_ENV", "development");
  expect((await proxy(request("/"))).headers.get("location")).toBeNull();
});

import { afterEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));
const { refreshSession } = vi.hoisted(() => ({ refreshSession: vi.fn() }));
vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({ auth: { getUser: refreshSession } }),
}));
import { proxy } from "../src/proxy";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

it("serves the generic brand image without session refresh or private caching", async () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://backend.example");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-publishable-key");
  for (const method of ["GET", "HEAD"]) {
    const response = await proxy(
      new NextRequest("https://wishfully.example/share-image?v=20261209", {
        method,
        headers: { cookie: "sb-example-auth-token=irrelevant" },
      }),
    );
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=86400");
    expect(response.headers.has("Set-Cookie")).toBe(false);
  }
  expect(refreshSession).not.toHaveBeenCalled();
});

it("keeps pages, personal previews and other methods on the private path", async () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://backend.example");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test-publishable-key");
  for (const [path, method] of [
    ["/", "GET"],
    ["/wishlists/" + "a".repeat(36) + "/share-image", "GET"],
    ["/api/wishlist-image/example", "GET"],
    ["/share-image/another-path", "GET"],
    ["/share-image", "POST"],
  ]) {
    const response = await proxy(
      new NextRequest("https://wishfully.example" + path, { method }),
    );
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  }
  expect(refreshSession).toHaveBeenCalledTimes(5);
});

it("preserves canonical-host redirects before the public cache exception", async () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("APP_ORIGIN", "https://wishfully.example");
  vi.stubEnv("LEGACY_APP_HOST", "old.example");
  const response = await proxy(
    new NextRequest("https://old.example/share-image?v=20261209", {
      headers: { host: "old.example" },
    }),
  );
  expect(response.status).toBe(307);
  expect(response.headers.get("Location")).toBe(
    "https://wishfully.example/share-image?v=20261209",
  );
  expect(response.headers.get("Cache-Control")).toBe("private, no-store");
});

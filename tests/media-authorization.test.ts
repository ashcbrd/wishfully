import { afterEach, beforeEach, expect, it, vi } from "vitest";
const rpc = vi.hoisted(() => vi.fn());
vi.mock("server-only", () => ({}));
vi.mock("@/server/service", () => ({ service: () => ({ rpc }) }));
import { POST } from "../src/app/api/wishlist-image/authorize/route";
const id = "22222222-2222-4222-8222-222222222222";
function request(body = JSON.stringify({ id }), token = "b".repeat(64)) {
  return new Request(
    "https://wishfully.example.test/api/wishlist-image/authorize",
    {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body,
    },
  );
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("MEDIA_STORAGE_PROVIDER", "r2");
  vi.stubEnv("R2_MEDIA_ORIGIN", "https://media.example.test");
  vi.stubEnv("R2_MEDIA_TOKEN", "a".repeat(64));
  vi.stubEnv("R2_AUTHORIZATION_SECRET", "b".repeat(64));
});
afterEach(() => vi.unstubAllEnvs());
it("denies missing or wrong credentials before any database lookup", async () => {
  expect((await POST(request(undefined, ""))).status).toBe(404);
  expect((await POST(request(undefined, "a".repeat(64)))).status).toBe(404);
  expect(rpc).not.toHaveBeenCalled();
});
it("rejects oversized, malformed and extra-field bodies", async () => {
  expect((await POST(request(" ".repeat(129)))).status).toBe(413);
  expect((await POST(request("invalid-json"))).status).toBe(400);
  expect(
    (await POST(request(JSON.stringify({ id, path: "private" })))).status,
  ).toBe(400);
  expect(rpc).not.toHaveBeenCalled();
});
it("returns only the authorized current public media path", async () => {
  rpc.mockResolvedValue({
    data: { path: "safe.webp", payment_qr: true, private: "never return" },
    error: null,
  });
  const result = await POST(request());
  expect(await result.json()).toEqual({ path: "safe.webp" });
  expect(result.headers.get("cache-control")).toBe("private, no-store");
  expect(rpc).toHaveBeenCalledWith("read_free_wishlist_image", {
    media_id: id,
  });
});
it("fails closed for a draft, expired/deleted image, unavailable database or disabled R2", async () => {
  rpc.mockResolvedValueOnce({ data: null, error: null }).mockResolvedValueOnce({
    data: null,
    error: { message: "private database detail" },
  });
  expect((await POST(request())).status).toBe(404);
  expect((await POST(request())).status).toBe(503);
  vi.stubEnv("MEDIA_STORAGE_PROVIDER", "supabase");
  expect((await POST(request())).status).toBe(404);
  expect(rpc).toHaveBeenCalledTimes(2);
});

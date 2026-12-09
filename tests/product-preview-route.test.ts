import { afterEach, beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  owner: vi.fn(),
  limit: vi.fn(),
  consume: vi.fn(),
  preview: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/free-wishlists", () => ({ editableWishlist: mocks.owner }));
vi.mock("@/server/service", () => ({
  limit: mocks.limit,
  consumeLimit: mocks.consume,
}));
vi.mock("@/server/product-preview", () => ({ previewProduct: mocks.preview }));
import { POST } from "../src/app/api/product-preview/route";
import { ActionError } from "../src/server/result";
const body = {
  access: { token: "a".repeat(64) },
  url: "https://shopee.ph/product/1/2",
};
function request(payload: unknown = body, origin = "https://wishfully.test") {
  return new Request("https://wishfully.test/api/product-preview", {
    method: "POST",
    headers: { origin, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("APP_ORIGIN", "https://wishfully.test");
  mocks.owner.mockResolvedValue({ wishlist: { id: "test-wishlist" } });
});
afterEach(() => vi.unstubAllEnvs());
it("requires same-origin requests, bounded input and a valid wishlist owner before fetching", async () => {
  expect((await POST(request(body, "https://evil.test"))).status).toBe(403);
  expect(
    (await POST(request({ ...body, url: "https://127.0.0.1" }))).status,
  ).toBe(400);
  expect((await POST(request({ ...body, url: "x".repeat(5000) }))).status).toBe(
    413,
  );
  mocks.owner.mockResolvedValue(null);
  expect((await POST(request())).status).toBe(403);
  expect(mocks.preview).not.toHaveBeenCalled();
});
it("enforces throttling and keeps failures compatible with manual entry", async () => {
  mocks.consume.mockRejectedValueOnce(
    new ActionError("Please wait and try again."),
  );
  expect((await POST(request())).status).toBe(429);
  expect(mocks.preview).not.toHaveBeenCalled();
  mocks.preview.mockRejectedValueOnce(
    new Error("Internal network error with private data"),
  );
  const response = await POST(request());
  expect(response.status).toBe(200);
  expect(await response.text()).not.toContain("private data");
});
it("returns only preview data without editing credentials and disables shared caching", async () => {
  mocks.preview.mockResolvedValue({
    provider: "Shopee",
    name: "Headphones",
    price: "500.00",
  });
  const response = await POST(request());
  expect(await response.json()).toEqual({
    product: { provider: "Shopee", name: "Headphones", price: "500.00" },
  });
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(mocks.consume).toHaveBeenCalledWith(
    "product-preview-wishlist:test-wishlist",
    40,
    3600,
  );
});

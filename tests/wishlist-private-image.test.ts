import { afterEach, beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  owner: vi.fn(),
  download: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/service", () => ({
  service: () => ({
    rpc: mocks.rpc,
    storage: { from: () => ({ download: mocks.download }) },
  }),
}));
vi.mock("@/server/free-wishlists", () => ({ editableWishlist: mocks.owner }));
import { POST } from "../src/app/api/wishlist-image/[id]/route";
const id = "d53babfe-875f-4ab8-95ca-56372bb7eb27";
const access = { token: "a".repeat(64) };
const request = (
  body = JSON.stringify(access),
  origin = "https://wishfully.test",
) =>
  POST(
    new Request(`https://wishfully.test/api/wishlist-image/${id}`, {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body,
    }),
    { params: Promise.resolve({ id }) },
  );
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("APP_ORIGIN", "https://wishfully.test");
  mocks.owner.mockResolvedValue({ hash: "verified-owner-hash" });
  mocks.rpc.mockResolvedValue({
    data: { path: `${id}/${id}.webp`, payment_qr: false },
  });
  mocks.download.mockResolvedValue({
    data: new Blob(["photo"], { type: "image/webp" }),
  });
});
afterEach(() => vi.unstubAllEnvs());
it("serves draft media only after server ownership verification and the media ownership RPC", async () => {
  const response = await request();
  expect(response.status).toBe(200);
  expect(mocks.owner).toHaveBeenCalledWith(access);
  expect(mocks.rpc).toHaveBeenCalledWith("read_owned_free_wishlist_image", {
    media_id: id,
    credential: "verified-owner-hash",
  });
  expect(response.headers.get("cache-control")).toBe("private, no-store");
});
it("rejects foreign origins, oversized or invalid input before ownership or storage reads", async () => {
  expect(
    (await request(JSON.stringify(access), "https://evil.test")).status,
  ).toBe(403);
  expect((await request("x".repeat(513))).status).toBe(413);
  expect((await request(JSON.stringify({ token: "invalid" }))).status).toBe(
    400,
  );
  expect(mocks.owner).not.toHaveBeenCalled();
  expect(mocks.download).not.toHaveBeenCalled();
});
it("does not load storage for another owner, stale media or unavailable lists", async () => {
  mocks.owner.mockResolvedValueOnce(null);
  expect((await request()).status).toBe(404);
  mocks.rpc.mockResolvedValueOnce({ data: null });
  expect((await request()).status).toBe(404);
  expect(mocks.download).not.toHaveBeenCalled();
});

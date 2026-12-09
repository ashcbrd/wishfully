import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  read: vi.fn(),
  render: vi.fn(),
  limit: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/free-wishlists", () => ({ readFreeWishlist: mocks.read }));
vi.mock("@/server/wishlist-share-image", () => ({
  renderWishlistShareImage: mocks.render,
}));
vi.mock("@/server/service", () => ({ limit: mocks.limit }));
import { GET } from "../src/app/wishlists/[slug]/share-image/route";
import { ActionError } from "../src/server/result";

const slug = "a".repeat(36);
function request(value = slug) {
  return GET(
    new Request(
      `https://wishfully.example/wishlists/${value}/share-image?title=Forged&theme=clay`,
    ),
    {
      params: Promise.resolve({ slug: value }),
    },
  );
}
beforeEach(() => {
  vi.resetAllMocks();
  mocks.read.mockResolvedValue({
    title: "Mia’s wishes",
    theme: "ocean",
    message: "Personal message not for previews",
    items: [{ payment_methods: [{ account: "Sensitive receiving account" }] }],
  });
  mocks.render.mockResolvedValue(new Uint8Array([137, 80, 78, 71]).buffer);
});

it("uses only the saved public title and theme, ignoring query overrides and other wishlist fields", async () => {
  const response = await request();
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("image/png");
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(response.headers.get("x-robots-tag")).toBe("noindex, noarchive");
  expect(mocks.read).toHaveBeenCalledWith(slug);
  expect(mocks.render).toHaveBeenCalledWith({
    title: "Mia’s wishes",
    theme: "ocean",
  });
});

it("rejects invalid and private credentials before lookup or rendering", async () => {
  for (const value of [
    "invalid",
    "a".repeat(64),
    "../account",
    "a".repeat(1000),
  ]) {
    expect((await request(value)).status).toBe(404);
  }
  expect(mocks.limit).not.toHaveBeenCalled();
  expect(mocks.read).not.toHaveBeenCalled();
  expect(mocks.render).not.toHaveBeenCalled();
});

it("rechecks public availability and stops rendering after expiry, deletion or moderation", async () => {
  expect((await request()).status).toBe(200);
  mocks.render.mockClear();
  mocks.read.mockResolvedValue(null);
  const response = await request();
  expect(response.status).toBe(404);
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(mocks.render).not.toHaveBeenCalled();
});

it("bounds rendering requests and returns safe recoverable errors", async () => {
  mocks.limit.mockRejectedValueOnce(new ActionError("Rate limited"));
  const limited = await request();
  expect(limited.status).toBe(429);
  expect(limited.headers.get("retry-after")).toBe("60");
  expect(mocks.read).not.toHaveBeenCalled();
  mocks.render.mockRejectedValueOnce(new Error("Internal secret"));
  const failure = await request();
  expect(failure.status).toBe(503);
  expect(await failure.text()).not.toContain("secret");
  expect((await request()).status).toBe(200);
  expect(mocks.limit).toHaveBeenCalledWith("wishlist-share-image", 120, 60);
});

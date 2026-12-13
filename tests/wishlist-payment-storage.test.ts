import { expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  account: vi.fn(),
  service: vi.fn(),
  storage: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/free-wishlists", () => ({ wishlistAccount: mocks.account }));
vi.mock("@/server/service", () => ({ service: mocks.service }));
vi.mock("@/server/media", () => ({ mediaStorage: mocks.storage }));
import { storeWishlistImage } from "../src/server/wishlist-image-storage";
it("blocks QR storage after a session expires, before reserving media or uploading", async () => {
  mocks.account.mockResolvedValue(null);
  await expect(
    storeWishlistImage(
      { id: "list", credential: "credential" },
      1,
      "gift",
      "method",
      Buffer.from("qr"),
    ),
  ).rejects.toThrow("Sign in with Google");
  expect(mocks.service).not.toHaveBeenCalled();
  expect(mocks.storage).not.toHaveBeenCalled();
});

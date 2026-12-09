import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  owner: vi.fn(),
  rpc: vi.fn(),
  store: vi.fn(),
  decode: vi.fn(),
  encode: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/service", () => ({
  service: () => ({ rpc: mocks.rpc }),
  limit: vi.fn(),
}));
vi.mock("@/server/free-wishlists", () => ({
  editableWishlist: mocks.owner,
  readFreeWishlist: vi.fn(),
  wishlistAccount: vi.fn(),
}));
vi.mock("@/server/free-wishlist-browser", () => ({
  rememberFreeWishlist: vi.fn(),
}));
vi.mock("@/server/imported-photo", () => ({
  decodeImportedPhoto: mocks.decode,
}));
vi.mock("@/server/images", () => ({ encodeImage: mocks.encode }));
vi.mock("@/server/wishlist-image-storage", () => ({
  storeWishlistImage: mocks.store,
}));
import { saveFreeGift } from "../src/app/wishlists/actions";
const access = { token: "a".repeat(64) };
const gift = "bfe12744-54bc-463d-96a5-edcbeb9840a0";
function form() {
  const f = new FormData();
  for (const [key, value] of Object.entries({
    name: "Imported gift",
    price: "500",
    quantity: "1",
    variant: "",
    url: "shopee.ph/product/1/2",
    kind: "item",
    imported_image: "preview-data",
  }))
    f.set(key, value);
  return f;
}
beforeEach(() => {
  vi.resetAllMocks();
  mocks.owner.mockResolvedValue({
    hash: "private-hash",
    wishlist: {
      id: "test-list",
      slug: "b".repeat(36),
      revision: 3,
      item_limit: 10,
    },
  });
  mocks.rpc.mockResolvedValue({ error: null });
  mocks.decode.mockResolvedValue(Buffer.from("validated-photo"));
  mocks.store.mockResolvedValue({});
  mocks.encode.mockResolvedValue({ bytes: Buffer.from("uploaded-photo") });
});
it("saves the gift before attaching its revalidated image at the next revision", async () => {
  const result = await saveFreeGift(access, 3, gift, false, {}, form());
  expect(result).toEqual({ success: "Gift saved." });
  expect(mocks.rpc.mock.calls[0]![1].patch.url).toBe(
    "https://shopee.ph/product/1/2",
  );
  expect(mocks.store).toHaveBeenCalledWith(
    expect.objectContaining({ id: "test-list", credential: "private-hash" }),
    4,
    gift,
    null,
    Buffer.from("validated-photo"),
  );
});
it("preserves the saved gift and reports a photo failure without inviting duplicate retries", async () => {
  mocks.store.mockRejectedValue(new Error("Storage unavailable"));
  const result = await saveFreeGift(access, 3, gift, false, {}, form());
  expect(result.error).toBeUndefined();
  expect(result.success).toContain("Gift saved. We couldn’t save its photo.");
});
it("does not store a photo after a stale gift write or failed authorization", async () => {
  mocks.rpc.mockResolvedValue({ error: { message: "Stale revision" } });
  expect(
    (await saveFreeGift(access, 3, gift, false, {}, form())).error,
  ).toBeDefined();
  expect(mocks.store).not.toHaveBeenCalled();
  mocks.owner.mockResolvedValue(null);
  expect(
    (await saveFreeGift(access, 3, gift, false, {}, form())).error,
  ).toBeDefined();
  expect(mocks.rpc).toHaveBeenCalledTimes(1);
});

it("saves a manual photo with the gift and gives it priority over automatic imports", async () => {
  const data = form();
  data.set("image", new File(["photo"], "gift.png", { type: "image/png" }));
  expect((await saveFreeGift(access, 3, gift, false, {}, data)).success).toBe(
    "Gift saved.",
  );
  expect(mocks.decode).not.toHaveBeenCalled();
  expect(mocks.encode).toHaveBeenCalled();
  expect(mocks.store).toHaveBeenCalledWith(
    expect.anything(),
    4,
    gift,
    null,
    Buffer.from("uploaded-photo"),
  );
});

it("rejects an invalid selected file before writing any gift", async () => {
  mocks.encode.mockResolvedValue({ error: "Choose a valid photo." });
  const data = form();
  data.set("image", new File(["invalid"], "gift.png", { type: "image/png" }));
  expect((await saveFreeGift(access, 3, gift, false, {}, data)).error).toBe(
    "Choose a valid photo.",
  );
  expect(mocks.rpc).not.toHaveBeenCalled();
  expect(mocks.store).not.toHaveBeenCalled();
});

import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  owner: vi.fn(),
  account: vi.fn(),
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
  wishlistAccount: mocks.account,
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
import {
  saveFreeGift,
  savePaymentMethod,
  uploadFreeGiftImage,
} from "../src/app/wishlists/actions";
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
  mocks.account.mockResolvedValue({ id: "verified-user" });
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
  expect(result).toEqual({
    success: "Gift saved.",
    focus: `gift-${gift}`,
    keepOpen: false,
  });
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
  expect(result.keepOpen).toBe(true);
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

function cashForm(withPayment = true) {
  const data = form();
  data.set("kind", "cash");
  data.set("url", "");
  data.delete("imported_image");
  if (withPayment) {
    data.set("provider", "My bank");
    data.set("recipient", "Sample Recipient");
    data.set("visibility", "on");
    data.set(
      "payment_qr",
      new File(["qr"], "receiving.png", { type: "image/png" }),
    );
  }
  return data;
}
it("saves cash receiving details atomically and attaches its lossless QR to that method", async () => {
  expect(
    (await saveFreeGift(access, 3, gift, false, {}, cashForm())).success,
  ).toBe("Gift saved.");
  expect(mocks.rpc).toHaveBeenCalledTimes(1);
  const [rpc, args] = mocks.rpc.mock.calls[0]!;
  expect(rpc).toBe("write_free_wishlist_cash_gift");
  expect(args.payment).toEqual({
    provider: "My bank",
    recipient: "Sample Recipient",
    account: "",
    visibility: "on",
  });
  expect(mocks.encode).toHaveBeenCalledWith(
    expect.any(File),
    expect.objectContaining({ paymentQr: true }),
  );
  expect(mocks.store).toHaveBeenCalledWith(
    expect.anything(),
    5,
    gift,
    args.method,
    Buffer.from("uploaded-photo"),
  );
});
it("keeps a name-only cash gift available without collecting payment details", async () => {
  expect(
    (await saveFreeGift(access, 3, gift, false, {}, cashForm(false))).success,
  ).toBe("Gift saved.");
  expect(mocks.rpc.mock.calls[0]![0]).toBe("write_free_wishlist_item");
  expect(mocks.encode).not.toHaveBeenCalled();
  expect(mocks.store).not.toHaveBeenCalled();
});
it("rejects missing payment consent, incomplete details and invalid QRs before writing", async () => {
  const data = cashForm();
  data.delete("visibility");
  expect(
    (await saveFreeGift(access, 3, gift, false, {}, data)).error,
  ).toBeDefined();
  data.set("visibility", "on");
  data.set("recipient", "  ");
  expect(
    (await saveFreeGift(access, 3, gift, false, {}, data)).error,
  ).toBeDefined();
  data.set("recipient", "Sample Recipient");
  mocks.encode.mockResolvedValue({ error: "Choose a valid QR image." });
  expect((await saveFreeGift(access, 3, gift, false, {}, data)).error).toBe(
    "Choose a valid QR image.",
  );
  expect(mocks.rpc).not.toHaveBeenCalled();
});
it("preserves a saved cash gift after a storage failure and directs recovery to its receiving details", async () => {
  mocks.store.mockRejectedValue(new Error("Storage unavailable"));
  const result = await saveFreeGift(access, 3, gift, false, {}, cashForm());
  expect(result.error).toBeUndefined();
  expect(result.focus).toBeUndefined();
  expect(result.success).toContain("Open Receiving details");
  expect(mocks.rpc).toHaveBeenCalledTimes(1);
});

function paymentForm() {
  return cashForm();
}

it("rejects guest QR uploads before any gift or payment write", async () => {
  mocks.account.mockResolvedValue(null);
  for (const result of [
    await saveFreeGift(access, 3, gift, false, {}, paymentForm()),
    await savePaymentMethod(access, 3, gift, gift, false, {}, paymentForm()),
  ])
    expect(result.error).toContain("Sign in with Google");
  expect(mocks.rpc).not.toHaveBeenCalled();
  expect(mocks.encode).not.toHaveBeenCalled();
  expect(mocks.store).not.toHaveBeenCalled();
});
it("rejects a guest calling the standalone QR upload action", async () => {
  mocks.account.mockResolvedValue(null);
  mocks.owner.mockResolvedValue({
    hash: "private-hash",
    wishlist: {
      id: "test-list",
      items: [{ id: gift, kind: "cash", payment_methods: [{ id: gift }] }],
    },
  });
  const f = paymentForm();
  f.set("image", f.get("payment_qr")!);
  expect(
    (await uploadFreeGiftImage(access, 3, gift, gift, {}, f)).error,
  ).toContain("Sign in with Google");
  expect(mocks.encode).not.toHaveBeenCalled();
  expect(mocks.store).not.toHaveBeenCalled();
});
it("allows verified signed-in creators to attach a receiving QR", async () => {
  mocks.account.mockResolvedValue({ id: "verified-user" });
  const result = await saveFreeGift(access, 3, gift, false, {}, paymentForm());
  expect(result.error).toBeUndefined();
  expect(mocks.rpc).toHaveBeenCalledWith(
    "write_free_wishlist_cash_gift",
    expect.any(Object),
  );
  expect(mocks.store).toHaveBeenCalled();
});
it("still allows guest cash gifts with account details and no QR", async () => {
  mocks.account.mockResolvedValue(null);
  const f = paymentForm();
  f.delete("payment_qr");
  f.set("account", "123456");
  expect(
    (await saveFreeGift(access, 3, gift, false, {}, f)).error,
  ).toBeUndefined();
  expect(mocks.rpc).toHaveBeenCalled();
});

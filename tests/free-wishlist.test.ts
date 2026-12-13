import { it, expect } from "vitest";
import {
  freeGiftInput,
  freeWishlistInput,
  paymentMethodInput,
  wishlistAccess,
  wishlistEditorPath,
} from "../src/domain/free-wishlist";
const gift = {
  name: "Headphones",
  price: "1299.50",
  quantity: 1,
  variant: "Cream",
  url: "https://example.test/gift",
};
it("accepts exactly one editing credential, without treating a public slug as ownership", () => {
  const token = "a".repeat(64);
  const id = "8c65d5bf-97b7-427e-8c71-2a681a368d82";
  expect(wishlistEditorPath(wishlistAccess.parse({ token }))).toBe(
    "/wishlists/edit/" + token,
  );
  expect(wishlistEditorPath(wishlistAccess.parse({ id }))).toBe(
    "/wishlists/mine/" + id,
  );
  for (const value of [
    {},
    { token, id },
    { token: "a".repeat(36) },
    { id: "../account" },
    { token, owner: id },
  ])
    expect(wishlistAccess.safeParse(value).success).toBe(false);
});
it("bounds account-free content and prices while keeping retailer links optional", () => {
  expect(freeGiftInput.parse(gift).price).toBe(129950);
  expect(freeGiftInput.parse({ ...gift, url: "" }).url).toBe("");
  expect(freeWishlistInput.safeParse({ title: " ", message: "" }).success).toBe(
    false,
  );
  expect(
    freeWishlistInput.safeParse({ title: "A", message: "x".repeat(1001) })
      .success,
  ).toBe(false);
  expect(freeGiftInput.safeParse({ ...gift, price: -1 }).success).toBe(false);
  expect(freeGiftInput.safeParse({ ...gift, price: "Infinity" }).success).toBe(
    false,
  );
});
it("supports optional cash goals without allowing product-only fields", () => {
  const cash = { ...gift, kind: "cash", price: "", variant: "", url: "" };
  expect(freeGiftInput.parse(cash).price).toBeNull();
  expect(freeGiftInput.parse({ ...cash, price: "1500.50" }).price).toBe(150050);
  for (const patch of [
    { url: gift.url },
    { variant: "Large" },
    { quantity: 2 },
    { kind: "payment" },
    { price: -1 },
  ])
    expect(freeGiftInput.safeParse({ ...cash, ...patch }).success).toBe(false);
});
it("keeps an unspecified budget distinct from zero and rejects invalid amounts", () => {
  for (const price of ["", "   ", undefined, null])
    expect(freeGiftInput.parse({ ...gift, price }).price).toBeNull();
  expect(freeGiftInput.parse({ ...gift, price: "0" }).price).toBe(0);
  for (const price of ["-0.01", "10000000.01", "abc", "NaN"])
    expect(freeGiftInput.safeParse({ ...gift, price }).success).toBe(false);
});
it("accepts arbitrary payment provider names, bounds details and requires sharing consent", () => {
  for (const provider of ["GCash", "Maya", "My local bank", "Another wallet"])
    expect(
      paymentMethodInput.parse({
        provider,
        recipient: "Test recipient",
        account: "0123456789",
        visibility: "on",
      }).provider,
    ).toBe(provider);
  const valid = { provider: "Bank", recipient: "Recipient", visibility: "on" };
  for (const patch of [
    { provider: " " },
    { provider: "x".repeat(61) },
    { recipient: "" },
    { account: "x".repeat(101) },
    { visibility: "off" },
  ])
    expect(paymentMethodInput.safeParse({ ...valid, ...patch }).success).toBe(
      false,
    );
});
it("rejects active-content, insecure and credential-bearing product links", () => {
  for (const url of [
    "not a URL",
    "not-a-link",
    "user@example.test/product",
    "user:secret@example.test/product",
    "shopee.ph\\@example.test/product",
    "ftp://example.test/product",
    "https://",
    "javascript:alert(1)",
    "data:text/html,test",
    "http://example.test",
    "https://user:secret@example.test",
    "https://example.test/" + "x".repeat(2000),
  ])
    expect(freeGiftInput.safeParse({ ...gift, url }).success).toBe(false);
});
it("adds HTTPS to bare product links while preserving product paths and tracking parameters", () => {
  for (const [input, expected] of [
    ["shopee.ph/product/123/456", "https://shopee.ph/product/123/456"],
    [
      "www.lazada.com.ph/products/gift.html",
      "https://www.lazada.com.ph/products/gift.html",
    ],
    [
      "  s.shopee.ph/abc?variant=1&ref=gift#details  ",
      "https://s.shopee.ph/abc?variant=1&ref=gift#details",
    ],
    ["//s.lazada.com.ph/s.abc", "https://s.lazada.com.ph/s.abc"],
    ["HTTPS://example.test/Gift?x=%2F", "https://example.test/Gift?x=%2F"],
    ["https://example.test/Gift?x=%2F", "https://example.test/Gift?x=%2F"],
    ["   ", ""],
  ])
    expect(freeGiftInput.parse({ ...gift, url: input }).url).toBe(expected);
});

it("validates cash categories while accepting older clients without them", () => {
  const cash = { ...gift, kind: "cash", variant: "", url: "" };
  expect(freeGiftInput.parse(cash).category).toBeUndefined();
  for (const category of [
    "donation",
    "birthday",
    "christmas",
    "wedding",
    "travel",
  ])
    expect(freeGiftInput.parse({ ...cash, category }).category).toBe(category);
  expect(
    freeGiftInput.safeParse({ ...cash, category: "untrusted-category" })
      .success,
  ).toBe(false);
});

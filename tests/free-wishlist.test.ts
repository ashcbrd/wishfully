import { it, expect } from "vitest";
import { freeGiftInput, freeWishlistInput } from "../src/domain/free-wishlist";
const gift = {
  name: "Headphones",
  price: "1299.50",
  quantity: 1,
  variant: "Cream",
  url: "https://example.test/gift",
};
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
it("rejects active-content, insecure and credential-bearing product links", () => {
  for (const url of [
    "not a URL",
    "https://",
    "javascript:alert(1)",
    "data:text/html,test",
    "http://example.test",
    "https://user:secret@example.test",
    "https://example.test/" + "x".repeat(2000),
  ])
    expect(freeGiftInput.safeParse({ ...gift, url }).success).toBe(false);
});

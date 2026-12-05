import { describe, it, expect } from "vitest";
import { eventInput, itemInput, freeExpiry } from "../src/domain/validation";
describe("input boundaries", () => {
  it("rejects executable and non-HTTPS links", () => {
    for (const url of [
      "javascript:alert(1)",
      "http://example.com",
      "data:text/html,x",
    ])
      expect(
        itemInput.safeParse({
          name: "Gift",
          price: 10,
          quantity: 1,
          variant: "",
          url,
        }).success,
      ).toBe(false);
  });
  it("converts peso prices to integer centavos", () => {
    expect(
      itemInput.parse({
        name: "Gift",
        price: "12.34",
        quantity: 1,
        variant: "",
        url: "",
      }).price,
    ).toBe(1234);
  });
  it("rejects inverted ranges", () => {
    expect(
      eventInput.safeParse({
        title: "Birthday",
        starts_at: "2027-01-01T12:00:00Z",
        location: "Manila",
        message: "",
        motif: "",
        minimum: 50,
        maximum: 10,
        has_wishlist: true,
      }).success,
    ).toBe(false);
  });
  it("uses elapsed days across month boundaries", () => {
    expect(freeExpiry(new Date("2026-12-15T00:00:00Z")).toISOString()).toBe(
      "2027-01-14T00:00:00.000Z",
    );
  });
});

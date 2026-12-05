import { it, expect } from "vitest";
import { verifiedSettlement } from "../src/domain/payment";
const payment = {
  id: "provider",
  requestReferenceNumber: "local",
  paymentStatus: "PAYMENT_SUCCESS",
  totalAmount: { value: "299.00", currency: "PHP" },
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:10:00Z",
};
const expected = { id: "provider", reference: "local", amount: 29900 };
it("verifies payment identity, reference, currency and exact price independently of redirect status", () => {
  expect(verifiedSettlement(payment, expected).status).toBe("PAYMENT_SUCCESS");
  for (const bad of [
    { ...payment, id: "other" },
    { ...payment, requestReferenceNumber: "other" },
    { ...payment, totalAmount: { value: "299", currency: "USD" } },
    { ...payment, totalAmount: { value: "1", currency: "PHP" } },
  ])
    expect(() => verifiedSettlement(bad, expected)).toThrow();
});
it("rejects invalid settlement dates", () => {
  expect(() =>
    verifiedSettlement({ ...payment, createdAt: "not a date" }, expected),
  ).toThrow();
  expect(() =>
    verifiedSettlement(
      { ...payment, createdAt: "2099-01-01T00:00:00Z" },
      expected,
    ),
  ).toThrow();
});

it("requires a provider settlement timestamp for success and rejects fractional centavos", () => {
  expect(() =>
    verifiedSettlement({ ...payment, updatedAt: undefined }, expected),
  ).toThrow();
  expect(() =>
    verifiedSettlement(
      { ...payment, totalAmount: { value: "299.004", currency: "PHP" } },
      expected,
    ),
  ).toThrow();
  expect(verifiedSettlement(payment, expected).paidAt).toBe(
    "2026-01-01T00:10:00.000Z",
  );
});

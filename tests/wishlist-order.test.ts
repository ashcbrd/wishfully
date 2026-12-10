import { expect, it } from "vitest";
import { wishlistGiftOrder } from "@/domain/free-wishlist";
const ids = Array.from(
  { length: 21 },
  (_, index) => `00000000-0000-4000-8000-${index.toString().padStart(12, "0")}`,
);
it("accepts only a bounded unique gift order", () => {
  expect(wishlistGiftOrder.safeParse(ids.slice(0, 20)).success).toBe(true);
  for (const order of [[], ids, [ids[0], ids[0]], ["not-an-id"], null])
    expect(wishlistGiftOrder.safeParse(order).success).toBe(false);
});

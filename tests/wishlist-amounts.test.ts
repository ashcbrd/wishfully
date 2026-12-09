import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { WishlistGiftCard } from "../src/components/free-wishlist/gift-card";

function render(
  kind: "item" | "cash",
  price: number | null,
  showAmount = true,
) {
  return renderToStaticMarkup(
    createElement(WishlistGiftCard, {
      item: {
        kind,
        name: "A thoughtful gift",
        price,
        description: "",
        variant: "",
        notes: "",
        url: "",
      },
      image: createElement("span"),
      showAmount,
    }),
  );
}
it.each(["item", "cash"] as const)(
  "keeps hidden %s amounts out of rendered markup",
  (kind) => {
    expect(render(kind, 123456)).toContain("₱1,234.56");
    for (const html of [render(kind, null), render(kind, 123456, false)]) {
      expect(html).not.toContain("₱");
      expect(html).not.toContain("123456");
      expect(html).not.toContain("Savings goal:");
      expect(html).toContain("A thoughtful gift");
    }
  },
);
it("displays a zero-priced item while treating a zero cash goal as optional", () => {
  expect(render("item", 0)).toContain("₱0.00");
  expect(render("cash", 0)).not.toContain("Savings goal:");
});

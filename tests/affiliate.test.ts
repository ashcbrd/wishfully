import { it, expect } from "vitest";
import { affiliateTarget } from "../src/domain/affiliate";
it("matches exact approved merchants and strips invitation context from redirects", () => {
  const rules = [
    {
      merchantHosts: ["shopee.ph"],
      affiliateHosts: ["approved.example"],
      template: "https://approved.example/link?url={url}",
    },
  ];
  const target = affiliateTarget("https://shopee.ph/item?variant=1", rules);
  expect(target.affiliate).toBe(true);
  expect(new URL(target.url).searchParams.get("url")).toBe(
    "https://shopee.ph/item?variant=1",
  );
  expect(
    affiliateTarget("https://shopee.ph.attacker.test/item", rules).affiliate,
  ).toBe(false);
});
it("rejects executable URLs, credential URLs and unapproved affiliate targets", () => {
  for (const url of [
    "javascript:alert(1)",
    "https://user:password@shopee.ph/item",
  ])
    expect(() => affiliateTarget(url, [])).toThrow();
  expect(() =>
    affiliateTarget("https://shopee.ph/item", [
      {
        merchantHosts: ["shopee.ph"],
        affiliateHosts: ["approved.example"],
        template: "https://attacker.test/?url={url}",
      },
    ]),
  ).toThrow();
});

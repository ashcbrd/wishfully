import { expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { parseProductMetadata } from "../src/server/product-metadata";

// Minimal shape from a public Lazada product response; no retailer scripts.
function fields() {
  return {
    primaryKey: { itemId: "4974514928", skuId: "29034147031" },
    tracking: {
      pagetype: "pdp",
      pdt_sku: 4974514928,
      pdt_simplesku: 29034147031,
      core: { country: "PH", currencyCode: "PHP" },
      pdt_price: "₱1,850.00",
    },
    globalConfig: { currency: "PHP" },
    productOption: {
      skuBase: { skus: [{ itemId: "4974514928", skuId: "29034147031" }] },
    },
  };
}
function markup(
  value = fields(),
  offers: unknown = {
    "@type": "AggregateOffer",
    availability: "https://schema.org/InStock",
  },
) {
  return `<script type="application/ld+json">${JSON.stringify({ "@type": "Product", name: "Building set", offers })}</script><script>\nvar __moduleData__ = ${JSON.stringify({ data: { root: { fields: value } } })};\nthrow new Error("This code must never run");\n</script>`;
}
const itemUrl = "https://www.lazada.com.ph/products/pdp-i4974514928.html";
const variantUrl =
  "https://www.lazada.com.ph/products/pdp-i4974514928-s29034147031.html";
function price(html: string, url = itemUrl) {
  return parseProductMetadata(html, new URL(url), "Lazada")?.price;
}

it("reads a single-SKU peso price when Lazada's JSON-LD omits monetary fields", () => {
  expect(price(markup())).toBe("1850.00");
});

it("requires an explicit matching variant when the item has multiple SKUs", () => {
  const value = fields();
  value.productOption.skuBase.skus.push({
    itemId: "4974514928",
    skuId: "29034147032",
  });
  expect(price(markup(value))).toBeUndefined();
  expect(price(markup(value), variantUrl)).toBe("1850.00");
  expect(
    price(markup(value), variantUrl.replace("s29034147031", "s29034147032")),
  ).toBeUndefined();
});

it("rejects mismatched products, currencies, SKUs, ranges and malformed amounts", () => {
  const invalid: ((value: ReturnType<typeof fields>) => void)[] = [
    (value) => {
      value.primaryKey.itemId = "999";
    },
    (value) => {
      value.tracking.pdt_sku = 999;
    },
    (value) => {
      value.tracking.pdt_simplesku = 999;
    },
    (value) => {
      value.tracking.core.currencyCode = "USD";
    },
    (value) => {
      value.globalConfig.currency = "USD";
    },
    (value) => {
      value.tracking.core.country = "SG";
    },
    (value) => {
      value.productOption.skuBase.skus = [];
    },
    (value) => {
      value.tracking.pdt_price = "₱1,850 - ₱2,500";
    },
    (value) => {
      value.tracking.pdt_price = "₱18,50.00";
    },
    (value) => {
      value.tracking.pdt_price = "₱10,000,001.00";
    },
  ];
  for (const mutate of invalid) {
    const value = fields();
    mutate(value);
    expect(price(markup(value))).toBeUndefined();
  }
});

it("does not replace an explicit offer or manufacture a price from URL parameters", () => {
  expect(price(markup(fields(), { price: 2000, priceCurrency: "PHP" }))).toBe(
    "2000.00",
  );
  expect(
    price(markup(fields(), { price: 20, priceCurrency: "USD" })),
  ).toBeUndefined();
  expect(
    price(
      markup(fields(), {
        lowPrice: 1800,
        highPrice: 2500,
        priceCurrency: "PHP",
      }),
    ),
  ).toBeUndefined();
  const html = '<meta property="og:title" content="Building set">';
  expect(price(html, itemUrl + "?price=1850&currency=PHP")).toBeUndefined();
});

it("ignores executable expressions and oversized embedded data", () => {
  expect(
    price(
      markup().replace('"pdt_price":"₱1,850.00"', '"pdt_price":process.exit()'),
    ),
  ).toBeUndefined();
  expect(
    price(
      markup().replace(
        "var __moduleData__",
        " ".repeat(300_001) + "var __moduleData__",
      ),
    ),
  ).toBeUndefined();
});

import { expect, it, vi } from "vitest";
import sharp from "sharp";
vi.mock("server-only", () => ({}));
import { productAddress } from "../src/domain/product-import";
import { parseProductMetadata } from "../src/server/product-metadata";
import { decodeImportedPhoto } from "../src/server/imported-photo";

it("recognizes the three stores and their shared short links without accepting lookalike hosts", () => {
  for (const url of [
    "shopee.ph/product/1/2",
    "https://ph.shp.ee/test",
    "https://s.shopee.ph/test",
    "https://s.lazada.com.ph/test",
    "https://www.lazada.com.ph/products/gift-i123.html",
    "https://vt.tiktok.com/test",
    "https://shop.tiktok.com/view/product/123",
  ])
    expect(productAddress(url)).not.toBeNull();
  for (const url of [
    "http://shopee.ph/product/1/2",
    "https://shopee.ph.attacker.test",
    "https://user@shopee.ph",
    "https://s.lazada.com.ph:8443/x",
    "https://127.0.0.1",
    "https://[::1]",
    "https://constructor",
    "https://shopee.ph\\@evil.test",
    "https://shopee.ph/" + "x".repeat(2001),
  ])
    expect(productAddress(url)).toBeNull();
});

it("extracts Shopee Open Graph data without interpreting markup as executable content", () => {
  const html = `<meta property="og:title" content="Cream headphones &amp; case | Shopee Philippines"><meta property="og:image" content="https://down-ph.img.susercontent.com/file/example"><meta property="product:price:amount" content="1499.50"><meta property="product:price:currency" content="PHP"><script>throw new Error('never execute')</script>`;
  expect(
    parseProductMetadata(
      html,
      new URL("https://shopee.ph/product/1/2"),
      "Shopee",
    ),
  ).toEqual({
    name: "Cream headphones & case",
    image: "https://down-ph.img.susercontent.com/file/example",
    price: "1499.50",
  });
});

it("extracts Lazada JSON-LD and TikTok product metadata", () => {
  const html = `<script type="application/ld+json">${JSON.stringify({ "@graph": [{ "@type": "Product", name: "Coffee maker", image: [{ url: "https://lzd-img-global.slatic.net/p/test.jpg" }], offers: { price: "2500", priceCurrency: "PHP" } }] })}</script>`;
  expect(
    parseProductMetadata(
      html,
      new URL("https://www.lazada.com.ph/products/coffee-i123.html"),
      "Lazada",
    )?.price,
  ).toBe("2500.00");
  const tiktok = `<meta property="og:title" content="Travel mug - TikTok Shop"><meta property="og:price:amount" content="350"><meta property="og:price:currency" content="PHP"><meta property="og:image" content="https://p16-oec-sg.ibyteimg.com/mug.webp">`;
  expect(
    parseProductMetadata(
      tiktok,
      new URL("https://shop.tiktok.com/view/product/123"),
      "TikTok Shop",
    ),
  ).toEqual({
    name: "Travel mug",
    price: "350.00",
    image: "https://p16-oec-sg.ibyteimg.com/mug.webp",
  });
});

it("does not invent PHP prices from unknown currencies, variant ranges or malformed offers", () => {
  for (const offers of [
    { price: 100, priceCurrency: "USD" },
    { price: 100 },
    { lowPrice: 20, highPrice: 100, priceCurrency: "PHP" },
    [
      { price: 20, priceCurrency: "PHP" },
      { price: 100, priceCurrency: "PHP" },
    ],
    { price: -1, priceCurrency: "PHP" },
  ]) {
    const html = `<script type="application/ld+json">${JSON.stringify({ "@type": "Product", name: "A gift", offers })}</script>`;
    expect(
      parseProductMetadata(
        html,
        new URL("https://shopee.ph/product/1/2"),
        "Shopee",
      )?.price,
    ).toBeUndefined();
  }
});

it("ignores login/challenge pages, video metadata and unrelated recommended products", () => {
  for (const name of [
    "Log in to Shopee",
    "Security Check",
    "TikTok - Make Your Day",
  ])
    expect(
      parseProductMetadata(
        `<meta property="og:title" content="${name}">`,
        new URL("https://shopee.ph/product/1/2"),
        "Shopee",
      ),
    ).toBeNull();
  expect(
    parseProductMetadata(
      '<meta property="og:title" content="A funny video">',
      new URL("https://www.tiktok.com/@person/video/123"),
      "TikTok Shop",
    ),
  ).toBeNull();
  const recommendations = `<script type="application/ld+json">${JSON.stringify([
    { "@type": "Product", name: "Wrong one" },
    { "@type": "Product", name: "Also wrong" },
  ])}</script>`;
  expect(
    parseProductMetadata(
      recommendations,
      new URL("https://shopee.ph/product/1/2"),
      "Shopee",
    ),
  ).toBeNull();
});

it("revalidates imported image bytes and rejects active content or oversized previews", async () => {
  const bytes = await sharp({
    create: { width: 20, height: 10, channels: 3, background: "#e8b5ca" },
  })
    .webp()
    .toBuffer();
  const decoded = await decodeImportedPhoto(
    "data:image/webp;base64," + bytes.toString("base64"),
  );
  expect((await sharp(decoded!).metadata()).format).toBe("webp");
  for (const value of [
    null,
    "https://evil.test/photo",
    "data:image/svg+xml;base64,PHN2Zz4=",
    "data:image/webp;base64," + Buffer.from("<svg></svg>").toString("base64"),
    "data:image/webp;base64," + "a".repeat(700000),
  ])
    expect(await decodeImportedPhoto(value)).toBeNull();
});

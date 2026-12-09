import { beforeEach, expect, it, vi } from "vitest";
import sharp from "sharp";

vi.mock("server-only", () => ({}));
vi.mock("../src/server/product-fetch", () => ({
  fetchProductResource: vi.fn(),
}));
import { fetchProductResource } from "../src/server/product-fetch";
import { previewProduct } from "../src/server/product-preview";

const fetchResource = vi.mocked(fetchProductResource);
const signal = AbortSignal.timeout(30_000);
function page(id: number, image = "https://ph-test-11.slatic.net/p/photo.jpg") {
  return {
    status: 200,
    url: new URL(`https://www.lazada.com.ph/products/gift-i${id}.html`),
    type: "text/html",
    bytes: Buffer.from(
      `<meta property="og:title" content="A thoughtful gift | Lazada"><meta property="og:image" content="${image}"><meta property="product:price:amount" content="1299"><meta property="product:price:currency" content="PHP">`,
    ),
  };
}
beforeEach(() => fetchResource.mockReset());

it("imports a retailer image/jpg response, validates its bytes and caches the preview", async () => {
  const source = page(7101);
  const bytes = await sharp({
    create: { width: 40, height: 20, channels: 3, background: "#f4e7db" },
  })
    .jpeg()
    .toBuffer();
  fetchResource.mockResolvedValueOnce(source).mockResolvedValueOnce({
    status: 200,
    url: new URL("https://ph-test-11.slatic.net/p/photo.jpg"),
    type: "image/jpg",
    bytes,
  });
  const result = await previewProduct(source.url.href, signal);
  expect(result).toMatchObject({
    provider: "Lazada",
    name: "A thoughtful gift",
    price: "1299.00",
  });
  expect(result?.image).toMatch(/^data:image\/webp;base64,/);
  expect(
    (
      await sharp(
        Buffer.from(result!.image!.split(",")[1]!, "base64"),
      ).metadata()
    ).format,
  ).toBe("webp");
  const imageAllowed = fetchResource.mock.calls[1]![1];
  expect(
    imageAllowed(new URL("https://ph-test-11.slatic.net/p/photo.jpg")),
  ).toBe(true);
  expect(
    imageAllowed(new URL("https://slatic.net.attacker.test/photo.jpg")),
  ).toBe(false);
  expect(imageAllowed(new URL("https://attacker.test/photo.jpg"))).toBe(false);
  expect(await previewProduct(source.url.href, signal)).toEqual(result);
  expect(fetchResource).toHaveBeenCalledTimes(2);
});

it("keeps name and price when a retailer photo cannot be downloaded", async () => {
  const source = page(7102);
  fetchResource
    .mockResolvedValueOnce(source)
    .mockRejectedValueOnce(new Error("blocked image"));
  expect(await previewProduct(source.url.href, signal)).toEqual({
    provider: "Lazada",
    name: "A thoughtful gift",
    price: "1299.00",
  });
});

it("does not trust active content labeled as a photo or non-HTML product pages", async () => {
  const source = page(7103);
  fetchResource.mockResolvedValueOnce(source).mockResolvedValueOnce({
    status: 200,
    url: new URL("https://ph-test-11.slatic.net/p/photo.jpg"),
    type: "image/jpg",
    bytes: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    ),
  });
  expect(
    (await previewProduct(source.url.href, signal))?.image,
  ).toBeUndefined();
  const document = page(7104);
  fetchResource.mockResolvedValueOnce({
    ...document,
    type: "application/octet-stream",
  });
  expect(await previewProduct(document.url.href, signal)).toBeNull();
});

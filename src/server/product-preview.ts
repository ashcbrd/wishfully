import "server-only";
import {
  productAddress,
  type ProductPreview,
  type ProductProvider,
} from "@/domain/product-import";
import { fetchProductResource } from "./product-fetch";
import { parseProductMetadata } from "./product-metadata";
import { encodeImage } from "./images";
import {
  IMAGE_UPLOAD_MAX_BYTES,
  PHOTO_UPLOAD_TARGET_BYTES,
} from "@/domain/image-policy";

const imageDomains: Record<ProductProvider, string[]> = {
  Shopee: ["susercontent.com", "shopee.ph", "shopeemobile.com"],
  Lazada: ["slatic.net", "lazada.com.ph"],
  "TikTok Shop": [
    "ibyteimg.com",
    "ibytedtos.com",
    "byteimg.com",
    "tiktokcdn.com",
    "tiktokcdn-us.com",
  ],
};
const cache = new Map<
  string,
  { expires: number; product: ProductPreview | null }
>();

export async function previewProduct(
  input: string,
  signal: AbortSignal,
): Promise<ProductPreview | null> {
  const address = productAddress(input);
  if (!address) return null;
  const key = address.url.href;
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.product;
  const page = await fetchProductResource(
    address.url,
    (url) => productAddress(url.href)?.provider === address.provider,
    2 * 1024 * 1024,
    signal,
  );
  if (!["text/html", "application/xhtml+xml"].includes(page.type)) return null;
  const metadata = parseProductMetadata(
    page.bytes.toString("utf8"),
    page.url,
    address.provider,
  );
  let product: ProductPreview | null = null;
  if (metadata) {
    product = {
      provider: address.provider,
      name: metadata.name,
      price: metadata.price,
    };
    if (metadata.image) {
      await importPreviewImage(metadata.image, product);
      async function importPreviewImage(
        imageUrl: string,
        product: ProductPreview,
      ) {
        try {
          const image = await fetchProductResource(
            new URL(imageUrl),
            (url) =>
              imageDomains[product.provider].some(
                (domain) =>
                  url.hostname === domain ||
                  url.hostname.endsWith("." + domain),
              ),
            IMAGE_UPLOAD_MAX_BYTES,
            signal,
          );
          if (
            ["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(
              image.type,
            )
          ) {
            const encoded = await encodeImage(
              new File([new Uint8Array(image.bytes)], "product"),
              {
                position: "centre",
                fit: "inside",
                maxBytes: PHOTO_UPLOAD_TARGET_BYTES,
              },
            );
            if (encoded.bytes)
              product.image =
                "data:image/webp;base64," + encoded.bytes.toString("base64");
          }
        } catch {
          /* Name and price remain useful when a photo cannot be imported. */
        }
      }
    }
  }
  // Public preview only, bounded per process. No drafts, owners or credentials.
  cache.delete(key);
  if (cache.size >= 20) cache.delete(cache.keys().next().value!);
  cache.set(key, {
    expires: Date.now() + (product ? 10 * 60_000 : 30_000),
    product,
  });
  return product;
}

import { normalizeProductLink } from "./product-link";

export type ProductProvider = "Shopee" | "Lazada" | "TikTok Shop";
const hosts: Record<string, ProductProvider> = {
  "shopee.ph": "Shopee",
  "www.shopee.ph": "Shopee",
  "s.shopee.ph": "Shopee",
  "shope.ee": "Shopee",
  "ph.shp.ee": "Shopee",
  "lazada.com.ph": "Lazada",
  "www.lazada.com.ph": "Lazada",
  "s.lazada.com.ph": "Lazada",
  "c.lazada.com.ph": "Lazada",
  "tiktok.com": "TikTok Shop",
  "www.tiktok.com": "TikTok Shop",
  "shop.tiktok.com": "TikTok Shop",
  "tiktokshop.com": "TikTok Shop",
  "www.tiktokshop.com": "TikTok Shop",
  "vt.tiktok.com": "TikTok Shop",
  "vm.tiktok.com": "TikTok Shop",
};

export function productAddress(input: string) {
  if (input.length > 2000 || /[\s\\]/.test(input.trim())) return null;
  try {
    const url = new URL(normalizeProductLink(input));
    const provider = Object.hasOwn(hosts, url.hostname)
      ? hosts[url.hostname]
      : undefined;
    if (
      !provider ||
      url.protocol !== "https:" ||
      url.port ||
      url.username ||
      url.password
    )
      return null;
    url.hash = "";
    return { url, provider };
  } catch {
    return null;
  }
}

export type ProductPreview = {
  provider: ProductProvider;
  name?: string;
  /** Decimal PHP amount, not centavos. Missing or ambiguous prices stay empty. */
  price?: string;
  /** Re-encoded WebP data URL, never a third-party browser request. */
  image?: string;
};
export type ProductPreviewResult = {
  product?: ProductPreview;
  message?: string;
};

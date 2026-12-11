import "server-only";
import { Parser } from "htmlparser2";
import type { ProductProvider } from "@/domain/product-import";

type ObjectValue = Record<string, unknown>;
const object = (value: unknown): value is ObjectValue =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";

function phpPrice(value: unknown, currency: unknown) {
  const amount = typeof value === "number" ? String(value) : text(value);
  if (
    text(currency).toUpperCase() !== "PHP" ||
    !/^\d+(?:\.\d{1,2})?$/.test(amount)
  )
    return undefined;
  const price = Number(amount);
  return price > 0 && price <= 10_000_000 ? price.toFixed(2) : undefined;
}

function offerPrice(value: unknown): string | undefined {
  const offers = Array.isArray(value) ? value : [value];
  const prices = offers.map((offer) =>
    object(offer) ? phpPrice(offer.price, offer.priceCurrency) : undefined,
  );
  // Do not turn a variant range, coupon amount or missing currency into a price.
  return prices.length && prices.every((price) => price && price === prices[0])
    ? prices[0]
    : undefined;
}

function imageValue(value: unknown): string {
  if (Array.isArray(value)) return imageValue(value[0]);
  return object(value) ? text(value.url || value.contentUrl) : text(value);
}

/** Lazada embeds a JSON literal alongside scripts. Parse that literal only. */
function lazadaEmbeddedPrice(script: string, url: URL) {
  const path = url.pathname.match(/\/products\/.+-i(\d+)(?:-s(\d+))?\.html$/);
  const literal = script.match(
    /(?:^|\n)\s*var __moduleData__\s*=\s*(\{[^\r\n]+\});\s*(?:\r?\n|$)/,
  );
  if (!path || !literal) return undefined;
  try {
    const embedded: unknown = JSON.parse(literal[1]!);
    const data = object(embedded) && embedded.data;
    const root = object(data) && data.root;
    const fields = object(root) && root.fields;
    if (!object(fields)) return undefined;
    const { primaryKey, tracking, globalConfig, productOption } = fields;
    if (
      !object(primaryKey) ||
      !object(tracking) ||
      !object(globalConfig) ||
      !object(productOption) ||
      !object(productOption.skuBase) ||
      !Array.isArray(productOption.skuBase.skus) ||
      !object(tracking.core)
    )
      return undefined;
    const identifier = (value: unknown) =>
      typeof value === "number" && Number.isSafeInteger(value)
        ? String(value)
        : text(value);
    const item = path[1];
    const selected = identifier(primaryKey.skuId);
    const skus = productOption.skuBase.skus;
    const core = tracking.core;
    const matchesSelectedProduct = () => {
      return !(
        !/^\d+$/.test(selected) ||
        identifier(primaryKey.itemId) !== item ||
        identifier(tracking.pdt_sku) !== item ||
        identifier(tracking.pdt_simplesku) !== selected ||
        tracking.pagetype !== "pdp" ||
        globalConfig.currency !== "PHP" ||
        core.currencyCode !== "PHP" ||
        core.country !== "PH" ||
        skus.length > 1000 ||
        (path[2] ? path[2] !== selected : skus.length !== 1) ||
        !skus.some(
          (sku) =>
            object(sku) &&
            identifier(sku.itemId) === item &&
            identifier(sku.skuId) === selected,
        )
      );
    };
    if (!matchesSelectedProduct()) return undefined;
    const amount = text(tracking.pdt_price).match(
      /^₱\s*((?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?)$/,
    );
    return amount ? phpPrice(amount[1]!.replaceAll(",", ""), "PHP") : undefined;
  } catch {
    // Expressions, malformed JSON and changed retailer shapes stay manual.
    return undefined;
  }
}

export function parseProductMetadata(
  html: string,
  url: URL,
  provider: ProductProvider,
) {
  const meta = new Map<string, string>();
  const structured: ObjectValue[] = [];
  let json = "";
  let inJson = false;
  let inLazada = false;
  let lazadaPrice: string | undefined;
  // Bounded JSON reads only. Page JavaScript is never evaluated.
  function visit(value: unknown, depth = 0) {
    if (depth > 8 || structured.length >= 20) return;
    if (Array.isArray(value)) {
      for (const entry of value.slice(0, 50)) visit(entry, depth + 1);
    } else if (object(value)) {
      const types = Array.isArray(value["@type"])
        ? value["@type"]
        : [value["@type"]];
      if (types.includes("Product")) structured.push(value);
      if (value["@graph"]) visit(value["@graph"], depth + 1);
      if (value.mainEntity) visit(value.mainEntity, depth + 1);
    }
  }
  collectMetadata();
  function collectMetadata() {
    const parser = new Parser(
      {
        onopentag(name, attributes) {
          if (name === "meta") {
            const key =
              attributes.property || attributes.name || attributes.itemprop;
            if (key && attributes.content && !meta.has(key.toLowerCase()))
              meta.set(key.toLowerCase(), attributes.content.trim());
          }
          if (name === "script") {
            inJson = attributes.type?.toLowerCase() === "application/ld+json";
            inLazada = provider === "Lazada" && !inJson && !attributes.src;
            json = "";
          }
        },
        ontext(value) {
          if ((inJson || inLazada) && json.length <= 300_000) json += value;
        },
        onclosetag(name) {
          if (name !== "script") return;
          if (json.length <= 300_000) {
            if (inJson) {
              try {
                visit(JSON.parse(json));
              } catch {
                /* Missing/invalid structured data is optional. */
              }
            } else if (inLazada) {
              lazadaPrice ??= lazadaEmbeddedPrice(json, url);
            }
          }
          inJson = false;
          inLazada = false;
        },
      },
      { decodeEntities: true },
    );

    parser.end(html);
  }
  const matching = structured.find((product) => {
    try {
      const address = text(product.url || product["@id"]);
      if (!address) return false;
      const candidate = new URL(address, url);
      return (
        candidate.origin === url.origin && candidate.pathname === url.pathname
      );
    } catch {
      return false;
    }
  });
  const product =
    matching ?? (structured.length === 1 ? structured[0] : undefined);
  const productPath =
    provider === "Shopee"
      ? /(?:\/product\/\d+\/\d+|\.\d+\.\d+)(?:\/|$)/.test(url.pathname)
      : provider === "Lazada"
        ? /\/products\/.+-i\d+(?:-s\d+)?\.html$/.test(url.pathname)
        : /\/(?:view\/product\/\d+|pdp\/.+\/\d+|product\/\d+)(?:\/|$)/.test(
            url.pathname,
          );
  if (!product && !productPath && meta.get("og:type") !== "product")
    return null;
  const name = text(product?.name || meta.get("og:title"))
    .replace(
      /\s+[|–-]\s+(?:Shopee(?: Philippines)?|Lazada(?: Philippines)?|TikTok Shop(?: Philippines)?)$/i,
      "",
    )
    .replace(/\s+/g, " ")
    .slice(0, 150);
  if (
    !name ||
    /^(?:shopee|lazada|tiktok|log\s?in|sign\s?in|access denied|just a moment|verify you|security check|page not found|product unavailable|robot check)(?:\s|[|:!.-]|$)/i.test(
      name,
    )
  )
    return null;
  const resolvedPrice = resolvePrice();
  function resolvePrice() {
    const offers = product?.offers;
    const incompleteOffer =
      offers === undefined ||
      (object(offers) &&
        ["price", "lowPrice", "highPrice", "priceSpecification"].every(
          (field) => offers[field] === undefined,
        ) &&
        (!offers.priceCurrency || offers.priceCurrency === "PHP"));
    const price =
      offers !== undefined
        ? offerPrice(offers)
        : phpPrice(
            meta.get("product:price:amount") ||
              meta.get("og:price:amount") ||
              meta.get("price"),
            meta.get("product:price:currency") ||
              meta.get("og:price:currency") ||
              meta.get("pricecurrency"),
          );
    const resolvedPrice = price ?? (incompleteOffer ? lazadaPrice : undefined);

    return resolvedPrice;
  }
  let image: string | undefined;
  const raw =
    imageValue(product?.image) ||
    meta.get("og:image:secure_url") ||
    meta.get("og:image");
  if (raw && raw.length <= 4000) {
    try {
      image = new URL(raw, url).href;
    } catch {
      /* Optional image. */
    }
  }
  return { name, price: resolvedPrice, image };
}

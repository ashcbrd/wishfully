import { z } from "zod";
import { wishlistAccess } from "@/domain/free-wishlist";
import {
  productAddress,
  type ProductPreviewResult,
} from "@/domain/product-import";
import { origin } from "@/server/config";
import { editableWishlist } from "@/server/free-wishlists";
import { consumeLimit, limit } from "@/server/service";
import { previewProduct } from "@/server/product-preview";
import { ActionError } from "@/server/result";

import { workCapacity } from "@/server/work-capacity";
const previewCapacity = workCapacity(4);

export const runtime = "nodejs";
export const maxDuration = 15;
const payload = z
  .object({ access: wishlistAccess, url: z.string().max(2000) })
  .strict();
const fallback =
  "We couldn’t get this product’s details. You can enter them below and add your own photo.";
function reply(body: ProductPreviewResult, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export async function POST(request: Request) {
  if (
    request.headers.get("origin") !== origin() ||
    request.headers.get("content-type")?.split(";")[0] !== "application/json"
  )
    return reply({ message: "This request could not be verified." }, 403);
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(10_000)]);
  try {
    await limit("product-preview", 100);
    const reader = request.body?.getReader();
    if (!reader) return reply({ message: fallback }, 400);
    const abort = () => {
      void reader.cancel().catch(() => undefined);
    };
    signal.addEventListener("abort", abort, { once: true });
    const chunks: Uint8Array[] = [];
    let length = 0;
    try {
      for (;;) {
        signal.throwIfAborted();
        const chunk = await reader.read();
        if (chunk.done) break;
        length += chunk.value.byteLength;
        if (length > 4096) {
          await reader.cancel();
          return reply({ message: "This link is too long." }, 413);
        }
        chunks.push(chunk.value);
      }
    } finally {
      signal.removeEventListener("abort", abort);
      reader.releaseLock();
    }
    const parsed = payload.safeParse(
      JSON.parse(Buffer.concat(chunks).toString("utf8")),
    );
    if (!parsed.success || !productAddress(parsed.data.url))
      return reply({ message: fallback }, 400);
    const owner = await editableWishlist(parsed.data.access);
    if (!owner)
      return reply(
        { message: "This wishlist is unavailable for editing." },
        403,
      );
    await consumeLimit(
      "product-preview-wishlist:" + owner.wishlist.id,
      40,
      3600,
    );
    const product = await previewCapacity(() =>
      previewProduct(parsed.data.url, signal),
    );
    return product ? reply({ product }) : reply({ message: fallback });
  } catch (error) {
    return reply(
      { message: error instanceof ActionError ? error.message : fallback },
      error instanceof ActionError ? 429 : 200,
    );
  }
}

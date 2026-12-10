import { mediaStorage } from "@/server/media";
import { mediaConfiguration } from "@/server/media-store";
import { z } from "zod";
import { service } from "@/server/service";
import sharp from "sharp";
import { origin } from "@/server/config";
import { editableWishlist } from "@/server/free-wishlists";
import { wishlistAccess } from "@/domain/free-wishlist";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success)
    return new Response(null, { status: 404 });
  const config = mediaConfiguration(process.env);
  if (
    config.provider === "r2" &&
    new URL(request.url).searchParams.get("download") !== "1"
  ) {
    return new Response(null, {
      status: 307,
      headers: {
        Location: config.origin + "/wishlists/" + id,
        "Cache-Control": "private, no-store",
      },
    });
  }
  const c = service();
  // One database projection verifies live-list, item and current photo/QR ownership.
  const { data: media } = await c.rpc("read_free_wishlist_image", {
    media_id: id,
  });
  return imageResponse(
    media,
    new URL(request.url).searchParams.get("download") === "1",
  );
}

/** Draft media is requested with a verified owner in the body, never a credential in a URL. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success)
    return new Response(null, { status: 404 });
  if (
    request.headers.get("origin") !== origin() ||
    request.headers.get("content-type")?.split(";")[0] !== "application/json"
  )
    return new Response(null, { status: 403 });
  try {
    const reader = request.body?.getReader();
    if (!reader) return new Response(null, { status: 400 });
    const chunks: Uint8Array[] = [];
    let length = 0;
    try {
      for (;;) {
        const next = await reader.read();
        if (next.done) break;
        length += next.value.byteLength;
        if (length > 512) {
          await reader.cancel();
          return new Response(null, { status: 413 });
        }
        chunks.push(next.value);
      }
    } finally {
      reader.releaseLock();
    }
    const parsed = wishlistAccess.safeParse(
      JSON.parse(Buffer.concat(chunks).toString("utf8")),
    );
    if (!parsed.success) return new Response(null, { status: 400 });
    const owner = await editableWishlist(parsed.data);
    if (!owner) return new Response(null, { status: 404 });
    const { data: media, error } = await service().rpc(
      "read_owned_free_wishlist_image",
      {
        media_id: id,
        credential: owner.hash,
      },
    );
    if (error) return new Response(null, { status: 404 });
    return imageResponse(media, false);
  } catch {
    return new Response(null, {
      status: 404,
      headers: { "Cache-Control": "private, no-store" },
    });
  }
}

async function imageResponse(
  media: { path: string; payment_qr: boolean } | null,
  download: boolean,
) {
  if (!media)
    return new Response(null, {
      status: 404,
      headers: { "Cache-Control": "private, no-store" },
    });
  const { data, error } = await mediaStorage()
    .from("free-wishlist-media")
    .download(media.path);
  if (error || !data) return new Response(null, { status: 404 });
  if (media.payment_qr && download) {
    const png = await sharp(Buffer.from(await data.arrayBuffer()), {
      limitInputPixels: 20000000,
    })
      .png()
      .toBuffer();
    return new Response(new Uint8Array(png), {
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": 'attachment; filename="payment-qr.png"',
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
  return new Response(data, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

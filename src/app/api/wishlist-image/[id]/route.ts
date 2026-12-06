import { z } from "zod";
import { service } from "@/server/service";
import sharp from "sharp";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success)
    return new Response(null, { status: 404 });
  const c = service();
  // One database projection verifies live-list, item and current photo/QR ownership.
  const { data: media } = await c.rpc("read_free_wishlist_image", {
    media_id: id,
  });
  if (!media) return new Response(null, { status: 404 });
  const { data, error } = await c.storage
    .from("free-wishlist-media")
    .download(media.path);
  if (error || !data) return new Response(null, { status: 404 });
  if (
    media.payment_qr &&
    new URL(request.url).searchParams.get("download") === "1"
  ) {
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

import QRCode from "qrcode";
import { origin } from "@/server/config";
import { readFreeWishlist } from "@/server/free-wishlists";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  if (!(await readFreeWishlist(slug)))
    return new Response("Wishlist unavailable", { status: 404 });
  const png = await QRCode.toBuffer(origin() + "/wishlists/" + slug, {
    width: 512,
    margin: 4,
    errorCorrectionLevel: "M",
  });
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `${new URL(request.url).searchParams.has("download") ? "attachment" : "inline"}; filename="wishfully-wishlist-qr.png"`,
      "Cache-Control": "private, no-store",
    },
  });
}

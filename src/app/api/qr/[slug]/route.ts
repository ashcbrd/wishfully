import QRCode from "qrcode";
import { origin } from "@/server/config";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  if (!/^[a-f0-9]{36}$/.test(slug))
    return new Response("Invalid link", { status: 400 });
  const view = new URL(request.url).searchParams.get("view");
  const route =
    view === "invitation" ? "/i/" : view === "wishlist" ? "/wishlist/" : "/w/";
  const invite = new URL(request.url).searchParams.get("invite") ?? "";
  if (invite && !/^[a-f0-9]{64}$/.test(invite))
    return new Response("Invalid link", { status: 400 });
  const png = await QRCode.toBuffer(
    origin() + route + slug + (invite ? "?invite=" + invite : ""),
    { width: 512, margin: 4, errorCorrectionLevel: "M" },
  );
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": 'attachment; filename="invitation-qr.png"',
      "Cache-Control": "private, no-store",
    },
  });
}

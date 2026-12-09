import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

// This is a generic brand image, never personalized with wishlist data.
export const dynamic = "force-static";

export async function GET() {
  const [regular, extraBold, logo, illustration] = await Promise.all([
    readFile(join(process.cwd(), "src/app/fonts/nunito-og-regular.ttf")),
    readFile(join(process.cwd(), "src/app/fonts/nunito-og-extrabold.ttf")),
    readFile(join(process.cwd(), "public/brand/wishfully-logo-v3.png")),
    readFile(join(process.cwd(), "public/brand/wishfully-og-art-v1.png")),
  ]);
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#fffaf6",
        color: "#582238",
        fontFamily: "Nunito",
      }}
    >
      {/* ImageResponse embeds source pixels; Next's image optimizer is not used. */}
      <img
        src={`data:image/png;base64,${logo.toString("base64")}`}
        alt="Wishfully"
        width={286}
        height={100}
        style={{ position: "absolute", left: 56, top: 29 }}
      />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          position: "absolute",
          left: 64,
          top: 165,
          width: 610,
          fontSize: 66,
          fontWeight: 800,
          lineHeight: 1.08,
          letterSpacing: "-2.6px",
        }}
      >
        <span>Make a wishlist.</span>
        <span>Help them choose</span>
        <span>a gift.</span>
      </div>
      <div
        style={{
          display: "flex",
          position: "absolute",
          flexDirection: "column",
          left: 66,
          top: 419,
          fontSize: 27,
          lineHeight: 1.35,
          color: "#70505c",
        }}
      >
        <span>Gift ideas and cash gifts,</span>
        <span>ready to share.</span>
      </div>
      <div
        style={{
          display: "flex",
          position: "absolute",
          left: 66,
          bottom: 49,
          fontSize: 25,
          fontWeight: 800,
        }}
      >
        wishfully.me
      </div>
      <img
        src={`data:image/png;base64,${illustration.toString("base64")}`}
        alt="A wishlist of gift ideas beside a wrapped present"
        width={550}
        height={550}
        style={{ position: "absolute", right: 18, top: 45 }}
      />
    </div>,
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Nunito", data: regular, weight: 400, style: "normal" },
        { name: "Nunito", data: extraBold, weight: 800, style: "normal" },
      ],
      headers: { "Cache-Control": "public, max-age=86400" },
    },
  );
}

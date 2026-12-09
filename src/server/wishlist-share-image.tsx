import "server-only";
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { wishlistThemes, type WishlistTheme } from "@/domain/wishlist-theme";
import { textLength } from "@/domain/text-limits";

// Only bundled artwork is loaded. Product images and payment QRs are never rendered.
const assets = Promise.all([
  readFile(join(process.cwd(), "src/app/fonts/nunito-og-regular.ttf")),
  readFile(join(process.cwd(), "src/app/fonts/nunito-og-extrabold.ttf")),
  readFile(join(process.cwd(), "public/brand/wishfully-logo-v3.png")),
  readFile(join(process.cwd(), "public/brand/wishfully-og-art-v1.png")),
]);

export async function renderWishlistShareImage({
  title,
  theme,
}: {
  title: string;
  theme: WishlistTheme;
}) {
  const [regular, bold, logo, illustration] = await assets;
  const palette = wishlistThemes[theme];
  const length = textLength(title);
  const titleSize = length > 90 ? 28 : length > 60 ? 34 : length > 36 ? 40 : 48;
  const response = new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        fontFamily: "Nunito",
        background: palette.paper,
        color: palette.accent,
      }}
    >
      <img
        src={`data:image/png;base64,${logo.toString("base64")}`}
        alt="Wishfully"
        width={230}
        height={80}
        style={{ position: "absolute", left: 58, top: 26 }}
      />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          position: "absolute",
          top: 137,
          left: 64,
          fontSize: 64,
          fontWeight: 800,
          lineHeight: 1.06,
          letterSpacing: "-2px",
        }}
      >
        <span>Here’s my</span>
        <span>wishlist.</span>
      </div>
      <div
        style={{
          display: "flex",
          position: "absolute",
          top: 304,
          left: 66,
          width: 614,
          fontSize: titleSize,
          fontWeight: 800,
          lineHeight: 1.2,
          wordBreak: "break-word",
        }}
      >
        {title}
      </div>
      <div
        style={{
          display: "flex",
          position: "absolute",
          left: 66,
          bottom: 48,
          fontSize: 25,
        }}
      >
        A few things I’d love to receive.
      </div>
      <div
        style={{
          display: "flex",
          position: "absolute",
          right: 40,
          top: 79,
          width: 450,
          height: 474,
          borderRadius: 52,
          background: palette.soft,
        }}
      />
      <img
        src={`data:image/png;base64,${illustration.toString("base64")}`}
        alt="A wishlist and a wrapped gift"
        width={490}
        height={490}
        style={{ position: "absolute", right: 17, top: 73 }}
      />
    </div>,
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Nunito", data: regular, weight: 400, style: "normal" },
        { name: "Nunito", data: bold, weight: 800, style: "normal" },
      ],
    },
  );
  // Finish rendering inside the route's error boundary, before sending headers.
  return response.arrayBuffer();
}

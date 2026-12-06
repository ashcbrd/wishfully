import { ImageResponse } from "next/og";
export function GET() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        padding: "64px 80px",
        background: "#fffaf6",
        color: "#582238",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ fontSize: 46, fontWeight: 700 }}>wishfully.</div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize: 70,
          lineHeight: 1.1,
          marginTop: 64,
          letterSpacing: "-3px",
        }}
      >
        <span>The gifts you’d love.</span>
        <span>One wishlist to share.</span>
      </div>
      <div style={{ display: "flex", marginTop: 46, fontSize: 27 }}>
        Gift ideas. Cash gifts. No account needed.
      </div>
      <div
        style={{
          display: "flex",
          position: "absolute",
          right: 70,
          bottom: 50,
          width: 150,
          height: 110,
          background: "#f1c5ce",
          border: "9px solid #582238",
          borderRadius: 12,
          transform: "rotate(-8deg)",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: -9,
            left: 54,
            width: 24,
            height: 110,
            background: "#f4dc70",
          }}
        />
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      headers: { "Cache-Control": "public, max-age=86400" },
    },
  );
}

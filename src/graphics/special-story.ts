import "server-only";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { join } from "node:path";
import QRCode from "qrcode";
import { type SpecialDesign, specialPalettes } from "@/domain/special-designs";
import type { StoryText } from "@/domain/story-designs";

/** Fixed 1080x1920 compositions share the preview's illustration and QR positions. */
export async function renderSpecialStory(
  design: SpecialDesign,
  text: StoryText,
  url: string,
  width: number,
  preview: boolean,
) {
  const canvas = createCanvas(width, (width * 16) / 9),
    c = canvas.getContext("2d");
  c.scale(width / 1080, width / 1080);
  const p = specialPalettes[design];
  c.fillStyle = {
    christmas: "#173f30",
    velvet: "#f9efdf",
    daydream: p.soft,
    conservatory: p.soft,
  }[design];
  c.fillRect(0, 0, 1080, 1920);
  c.strokeStyle = design === "christmas" ? "#bfa867" : p.medium;
  c.lineWidth = 2;
  c.strokeRect(32, 32, 1016, 1856);
  const ink = design === "christmas" ? "#fff3d8" : p.ink;
  let headlineMode = false;
  function words(
    value: string,
    x: number,
    y: number,
    maxWidth: number,
    size: number,
    maxLines: number,
    align: "left" | "center" = "center",
    color = ink,
  ) {
    let lines: string[] = [];
    do {
      c.font =
        headlineMode && design !== "daydream"
          ? `600 ${size}px "Wishfully Serif"`
          : `800 ${size}px "Wishfully Story"`;
      lines = [];
      let line = "";
      for (const word of value.split(/\s+/)) {
        const next = line ? line + " " + word : word;
        if (c.measureText(next).width > maxWidth && line) {
          lines.push(line);
          line = word;
        } else line = next;
      }
      if (line) lines.push(line);
      if (
        lines.length <= maxLines &&
        lines.every((v) => c.measureText(v).width <= maxWidth)
      )
        break;
      size -= 2;
    } while (size > 12);
    c.fillStyle = color;
    c.textAlign = align;
    c.textBaseline = "top";
    lines
      .slice(0, maxLines)
      .forEach((line, i) => c.fillText(line, x, y + i * size * 1.12, maxWidth));
  }
  words(text.label || "A little wishlist", 540, 105, 850, 24, 2);
  const headline =
    text.headline ||
    {
      velvet: "For me, with love.",
      daydream: "Little wishes. Big daydreams.",
      conservatory: "A little room for wishes.",
      christmas: "Christmas wishes, wrapped in love.",
    }[design];
  headlineMode = true;
  words(
    headline,
    design === "daydream" ? 86 : 540,
    235,
    900,
    110,
    3,
    design === "daydream" ? "left" : "center",
  );
  headlineMode = false;
  const art = await loadImage(
    join(process.cwd(), `public/artwork/collection/${design}.webp`),
  );
  const artBox =
    design === "velvet"
      ? [0, 594, 1080, 983]
      : design === "daydream"
        ? [-54, 518, 1188, 821]
        : design === "conservatory"
          ? [-86, 572, 1253, 983]
          : [-140, 572, 1242, 853];
  const [x, y, w, h] = artBox,
    scale = Math.min(w / art.width, h / art.height);
  c.drawImage(
    art,
    x + (w - art.width * scale) / 2,
    y + (h - art.height * scale) / 2,
    art.width * scale,
    art.height * scale,
  );
  const positions = {
    velvet: [405, 1020, 270],
    daydream: [151, 1220, 281],
    conservatory: [400, 1110, 281],
    christmas: [650, 1300, 302],
  };
  const [qx, qy, size] = positions[design];
  if (design !== "velvet") {
    c.fillStyle = "#fff9e6";
    if (design === "daydream") {
      c.save();
      c.translate(540, 1370);
      c.rotate((-6 * Math.PI) / 180);
      c.beginPath();
      c.roundRect(-432, -185, 864, 370, 24);
      c.fill();
      c.restore();
    } else {
      c.beginPath();
      c.roundRect(qx - 34, qy - 76, size + 68, size + 170, 22);
      c.fill();
    }
  }
  c.fillStyle = "#fff";
  c.fillRect(qx, qy, size, size);
  const qr = await loadImage(
    await QRCode.toBuffer(url, {
      width: 512,
      margin: 4,
      errorCorrectionLevel: "M",
    }),
  );
  c.drawImage(qr, qx, qy, size, size);
  if (design === "daydream")
    words("Your ticket to my wishlist", 710, 1290, 380, 39, 3, "center", p.ink);
  else {
    words(
      "Peek at my wishlist",
      qx + size / 2,
      qy + size + 20,
      size + 50,
      25,
      2,
      "center",
      p.ink,
    );
  }
  if (preview) {
    c.fillStyle = "#fff";
    c.fillRect(qx + 20, qy + size / 2 - 20, size - 40, 40);
    words(
      "PREVIEW",
      qx + size / 2,
      qy + size / 2 - 15,
      size - 50,
      25,
      1,
      "center",
      p.ink,
    );
  }
  words(
    text.note,
    design === "christmas" ? 300 : 540,
    design === "christmas" ? 1450 : 1650,
    design === "christmas" ? 420 : 880,
    28,
    3,
  );
  words("No gift is ever expected.", 540, 1775, 850, 20, 1);
  words("wishfully", 920, 1840, 220, 30, 1);
  if (design === "christmas")
    for (let i = 0; i < 16; i++) {
      c.fillStyle = ["#ff646d", "#6eea9b", "#ffd15a", "#75b8ff", "#f69add"][
        i % 5
      ];
      c.beginPath();
      c.ellipse(40 + i * 66, 48, 7, 12, 0, 0, Math.PI * 2);
      c.fill();
    }
  return canvas.encode("png");
}

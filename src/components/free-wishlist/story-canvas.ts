import type { WishlistPalette } from "./wishlist-theme";
import type { StoryQR } from "@/domain/story-designs";

type Context = CanvasRenderingContext2D;
export type StoryArtwork = Record<
  "gift" | "heart" | "seal" | "envelope" | "ribbon",
  HTMLImageElement
>;
type TextOptions = {
  size?: number;
  width?: number;
  color?: string;
  weight?: number;
  align?: "start" | "middle" | "end";
  max?: number;
  leading?: number;
  spacing?: number;
};

function wrap(context: Context, value: string, width: number) {
  const segments = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  const lines: string[] = [];
  for (const paragraph of value.split("\n")) {
    let line = "";
    for (const word of paragraph.trim().split(/\s+/u)) {
      if (!word) continue;
      const candidate = line ? line + " " + word : word;
      if (context.measureText(candidate).width <= width) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      for (const { segment } of segments.segment(word)) {
        if (line && context.measureText(line + segment).width > width) {
          lines.push(line);
          line = "";
        }
        line += segment;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

/** Paint the approved compositions directly, without HTML or SVG injection. */
export function createStoryPainter(
  context: Context,
  artwork: StoryArtwork,
  palette: WishlistPalette,
  qrPosition: StoryQR,
  environment?: { font: string; path: (value: string) => Path2D },
) {
  const c = {
    a: palette.accent,
    s: palette.soft,
    m: palette.medium,
    h: palette.highlight,
    p: palette.paper,
  };
  function saved(draw: () => void) {
    context.save();
    try {
      draw();
    } finally {
      context.restore();
    }
  }
  function rotate(angle: number, x: number, y: number, draw: () => void) {
    saved(() => {
      context.translate(x, y);
      context.rotate((angle * Math.PI) / 180);
      context.translate(-x, -y);
      draw();
    });
  }
  function qrFrame(draw: () => void) {
    const { angle, cx, cy, offsetY } = qrPosition;
    saved(() => {
      context.translate(0, offsetY);
      rotate(angle, cx, cy, draw);
    });
  }
  function shadow(draw: () => void, opacity = "2e") {
    saved(() => {
      const transform = context.getTransform();
      const scale = Math.hypot(transform.a, transform.b);
      context.shadowColor = c.a + opacity;
      context.shadowOffsetY = 18 * scale;
      context.shadowBlur = 30 * scale;
      draw();
    });
  }
  function rect(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    radius = 0,
  ) {
    context.fillStyle = color;
    context.beginPath();
    context.roundRect(x, y, w, h, radius);
    context.fill();
  }
  function shape(
    path: string,
    fill?: string | CanvasGradient,
    stroke?: string | CanvasGradient,
    width = 2,
  ) {
    const geometry = environment ? environment.path(path) : new Path2D(path);
    if (fill) {
      context.fillStyle = fill;
      context.fill(geometry);
    }
    if (stroke) {
      context.strokeStyle = stroke;
      context.lineWidth = width;
      context.lineCap = "round";
      context.lineJoin = "round";
      context.stroke(geometry);
    }
  }
  function line(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    width = 2,
  ) {
    shape("M" + x1 + " " + y1 + "L" + x2 + " " + y2, undefined, color, width);
  }
  function text(
    x: number,
    y: number,
    value: string,
    options: TextOptions = {},
  ) {
    if (!value.trim()) return;
    const {
      size: initialSize = 40,
      width = 880,
      color = c.a,
      weight = 600,
      align = "start",
      max = 3,
      leading = 1.15,
      spacing = 0,
    } = options;
    saved(() => {
      const family =
        environment?.font || context.canvas.style.fontFamily || "sans-serif";
      let size = initialSize;
      let lines: string[];
      context.letterSpacing = "0px";
      do {
        context.font = weight + " " + size + "px " + family;
        lines = wrap(context, value, width);
        if (lines.length <= max || size <= 12) break;
        size -= 2;
      } while (true);
      context.letterSpacing = (spacing * size) / initialSize + "px";
      context.textAlign =
        align === "middle" ? "center" : align === "end" ? "right" : "left";
      context.textBaseline = "alphabetic";
      context.fillStyle = color;
      lines.forEach((value, index) =>
        context.fillText(value, x, y + index * size * leading),
      );
    });
  }
  function brand(
    x: number,
    y: number,
    color = c.a,
    align: TextOptions["align"] = "middle",
  ) {
    text(x, y, "wishfully", {
      size: 42,
      color,
      weight: 750,
      align,
      width: 300,
      max: 1,
      spacing: -1.4,
    });
  }
  function image(
    name: keyof StoryArtwork,
    x: number,
    y: number,
    w: number,
    h: number,
    angle = 0,
    clip?: string,
  ) {
    rotate(angle, x + w / 2, y + h / 2, () => {
      const asset = artwork[name];
      context.translate(x, y);
      context.scale(w / asset.naturalWidth, h / asset.naturalHeight);
      if (clip)
        context.clip(environment ? environment.path(clip) : new Path2D(clip));
      context.drawImage(asset, 0, 0);
    });
  }
  function art(
    name: keyof StoryArtwork,
    x: number,
    y: number,
    size: number,
    angle = 0,
    clip?: string,
  ) {
    image(name, x, y, size, size, angle, clip);
  }
  function circle(x: number, y: number, radius: number, color: string) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }
  function gradient(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    colors: string[],
  ) {
    const paint = context.createLinearGradient(x1, y1, x2, y2);
    colors.forEach((color, index) =>
      paint.addColorStop(index / (colors.length - 1), color),
    );
    return paint;
  }
  function tonalRibbon(draw: () => void) {
    saved(() => {
      context.globalAlpha = 0.19;
      context.globalCompositeOperation = "luminosity";
      draw();
    });
  }
  function qr(image: HTMLCanvasElement) {
    qrFrame(() => {
      context.imageSmoothingEnabled = false;
      const { x, y, size } = qrPosition;
      context.drawImage(image, x, y, size, size);
    });
  }
  return {
    c,
    rect,
    shape,
    line,
    text,
    brand,
    image,
    art,
    circle,
    rotate,
    qrFrame,
    shadow,
    gradient,
    tonalRibbon,
    qr,
  };
}
export type StoryPainter = ReturnType<typeof createStoryPainter>;

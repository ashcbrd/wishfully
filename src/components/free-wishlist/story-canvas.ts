import { brandSparkPath } from "@/components/brand-artwork";

export type StoryCanvas = CanvasRenderingContext2D;

function wrap(context: StoryCanvas, text: string, width: number) {
  const segments = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.trim().split(/\s+/u)) {
      const candidate = line ? `${line} ${word}` : word;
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
    lines.push(line);
  }
  return lines;
}

/** Fit the complete text inside a reserved box, preserving deliberate line breaks. */
export function storyText(
  context: StoryCanvas,
  text: string,
  options: {
    x: number;
    y: number;
    width: number;
    height: number;
    size: number;
    colour: string;
    weight?: number;
    align?: "left" | "center";
    middle?: boolean;
  },
) {
  const {
    x,
    y,
    width,
    height,
    colour,
    weight = 500,
    align = "left",
    middle = false,
  } = options;
  const font = context.canvas.style.fontFamily || "sans-serif";
  let size = options.size;
  let lines: string[];
  while (true) {
    context.font = `${weight} ${size}px ${font}`;
    lines = wrap(context, text, width);
    if (lines.length * size * 1.1 <= height || size <= 12) break;
    size -= 2;
  }
  context.fillStyle = colour;
  context.textAlign = align;
  context.textBaseline = "top";
  const top = y + (middle ? (height - lines.length * size * 1.1) / 2 : 0);
  lines.forEach((line, index) =>
    context.fillText(
      line,
      align === "center" ? x + width / 2 : x,
      top + index * size * 1.1,
    ),
  );
}

export function storyRect(
  context: StoryCanvas,
  colour: string,
  x: number,
  y: number,
  width: number,
  height: number,
  radius = 0,
) {
  context.fillStyle = colour;
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  context.fill();
}

export function storyArt(
  context: StoryCanvas,
  image: HTMLImageElement,
  x: number,
  y: number,
  size: number,
  angle = 0,
) {
  context.save();
  context.translate(x + size / 2, y + size / 2);
  context.rotate((angle * Math.PI) / 180);
  context.drawImage(image, -size / 2, -size / 2, size, size);
  context.restore();
}

export function storyPaper(
  context: StoryCanvas,
  colour: string,
  x: number,
  y: number,
  width: number,
  height: number,
  angle: number,
  radius = 18,
) {
  context.save();
  context.translate(x + width / 2, y + height / 2);
  context.rotate((angle * Math.PI) / 180);
  context.shadowColor = "#49223322";
  context.shadowBlur = 28;
  context.shadowOffsetY = 16;
  storyRect(context, colour, -width / 2, -height / 2, width, height, radius);
  context.restore();
}

export function storyLine(
  context: StoryCanvas,
  colour: string,
  points: number[][],
  width = 3,
  dash: number[] = [],
) {
  context.save();
  context.strokeStyle = colour;
  context.lineWidth = width;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.setLineDash(dash);
  context.beginPath();
  points.forEach(([x, y], index) =>
    index ? context.lineTo(x, y) : context.moveTo(x, y),
  );
  context.stroke();
  context.restore();
}

export function storySpark(
  context: StoryCanvas,
  x: number,
  y: number,
  radius: number,
  colour: string,
) {
  context.save();
  context.translate(x, y);
  context.fillStyle = colour;
  context.scale(radius / 50, radius / 50);
  context.fill(new Path2D(brandSparkPath));
  context.restore();
}

export function storyLabel(
  context: StoryCanvas,
  label: string,
  x: number,
  y: number,
  width: number,
  colour: string,
  background: string,
) {
  if (!label.trim()) return;
  storyPaper(context, background, x, y, width, 88, -3, 10);
  storyText(context, label, {
    x: x + 22,
    y: y + 11,
    width: width - 44,
    height: 64,
    size: 40,
    weight: 600,
    colour,
    align: "center",
    middle: true,
  });
}

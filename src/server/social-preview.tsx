import "server-only";
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { wishlistThemes, type WishlistTheme } from "@/domain/wishlist-theme";
import { textLength, textLimits } from "@/domain/text-limits";

type Design = "unwrapped" | "bow";
type RasterText = { data: Buffer; width: number; height: number; size: number };
const width = 1200;
const height = 630;
const assets = Promise.all([
  readFile(join(process.cwd(), "src/app/fonts/nunito-og-regular.ttf")),
  readFile(join(process.cwd(), "src/app/fonts/nunito-og-extrabold.ttf")),
  readFile(join(process.cwd(), "public/brand/wishfully-logo-v3.png")),
  readFile(join(process.cwd(), "public/brand/wishfully-mark-ribbon.webp")),
  readFile(join(process.cwd(), "public/brand/og-v3/ribbon.png")),
]);

// Seven fixed artwork variants at most. Personal titles are never cached here.
const backgrounds = new Map<string, Promise<string>>();
const uri = (buffer: Buffer) =>
  `data:image/png;base64,${buffer.toString("base64")}`;
const picture = (src: string, x: number, y: number, w: number, h: number) =>
  `<image href="${src}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;

function mix(a: string, b: string, amount: number) {
  return (
    "#" +
    [1, 3, 5]
      .map((i) => {
        const from = parseInt(a.slice(i, i + 2), 16);
        const to = parseInt(b.slice(i, i + 2), 16);
        return Math.round(from + (to - from) * amount)
          .toString(16)
          .padStart(2, "0");
      })
      .join("")
  );
}

async function rasterText(
  value: string,
  color: string,
  size: number,
  maxWidth: number,
  weight: 400 | 800 = 800,
  spacing = 0,
): Promise<RasterText> {
  const [regular, bold] = await assets;
  // JSX handles escaping. No title, URL or user markup enters the SVG artwork.
  const rendered = new ImageResponse(
    <div
      style={{
        display: "flex",
        width: maxWidth,
        fontFamily: "Nunito",
        fontSize: size,
        fontWeight: weight,
        lineHeight: 1.03,
        letterSpacing: spacing,
        whiteSpace: "pre-wrap",
        wordBreak: "break-word",
        color,
      }}
    >
      {value}
    </div>,
    {
      width: maxWidth,
      height: 1024,
      fonts: [
        { name: "Nunito", data: regular, weight: 400, style: "normal" },
        { name: "Nunito", data: bold, weight: 800, style: "normal" },
      ],
    },
  );
  const { data, info } = await sharp(Buffer.from(await rendered.arrayBuffer()))
    .trim()
    .png()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height, size };
}

async function fittedTitle(value: string, color: string, design: Design) {
  const availableWidth = design === "bow" ? 738 : 611;
  const availableHeight = design === "bow" ? 172 : 140;
  const length = textLength(value);
  const maximum = design === "bow" ? (length > 60 ? 48 : 85) : 73;
  const largest = await rasterText(value, color, maximum, availableWidth);
  if (largest.height <= availableHeight) return largest;
  // Wrapping changes in steps, so proportional scaling can make text too small.
  let low = 12,
    high = maximum - 1,
    best: RasterText | undefined;
  while (low <= high) {
    const size = Math.floor((low + high) / 2);
    const result = await rasterText(value, color, size, availableWidth);
    if (result.height <= availableHeight) {
      best = result;
      low = size + 1;
    } else high = size - 1;
  }
  if (!best) throw new Error("Social preview title did not fit");
  return best;
}

function slab(
  id: string,
  x: number,
  y: number,
  w: number,
  h: number,
  face: string,
  edge: string,
  accent: string,
  depth: number,
  radius: number,
) {
  return `<defs><linearGradient id="${id}" x2="30%" y2="100%"><stop stop-color="${face}"/><stop offset="1" stop-color="${mix(face, accent, 0.045)}"/></linearGradient><clipPath id="${id}-clip"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}"/></clipPath></defs>
    <rect x="${x + depth * 0.75}" y="${y + depth}" width="${w}" height="${h}" rx="${radius}" fill="${edge}" filter="url(#shadow)"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="url(#${id})"/>
    <path d="M${x + 2} ${y + h - radius}V${y + radius}Q${x + 2} ${y + 2} ${x + radius} ${y + 2}H${x + w - radius}" fill="none" stroke="${mix(face, "#ffffff", 0.35)}" stroke-width="4"/>
    <g clip-path="url(#${id}-clip)"><rect x="${x}" y="${y}" width="${w}" height="${h}" filter="url(#grain)" opacity=".1"/></g>`;
}

async function artwork(design: Design, theme: WishlistTheme) {
  const key = `${design}:${theme}`;
  let cached = backgrounds.get(key);
  if (!cached) {
    cached = buildArtwork(design, theme).catch((error: unknown) => {
      backgrounds.delete(key);
      throw error;
    });
    backgrounds.set(key, cached);
  }
  return cached;
}

async function buildArtwork(design: Design, theme: WishlistTheme) {
  const p = wishlistThemes[theme];
  const [, , logo, mark, ribbon] = await assets;
  const wordmarkMask = await sharp(logo)
    .extract({ left: 635, top: 145, width: 1460, height: 510 })
    .resize(584, 204)
    .png()
    .toBuffer();
  const wordmark = await sharp({
    create: { width: 584, height: 204, channels: 4, background: p.accent },
  })
    .composite([{ input: wordmarkMask, blend: "dest-in" }])
    .png()
    .toBuffer();
  const markPng = uri(await sharp(mark).png().toBuffer());
  const brand = (x: number, y: number, w: number) => {
    const h = w / 4.1,
      markHeight = (w * 0.36 * 341) / 512;
    return (
      picture(
        markPng,
        x - w * 0.04,
        y + (h - markHeight) / 2,
        w * 0.36,
        markHeight,
      ) + picture(uri(wordmark), x + w * 0.3, y, w * 0.7, h)
    );
  };
  const isHome = design === "unwrapped";
  const [label, note, domain] = await Promise.all([
    rasterText(
      isHome ? "A LITTLE HINT GOES A LONG WAY" : "SOMETHING SPECIAL, FROM ME",
      p.accent,
      17,
      650,
      800,
      2,
    ),
    rasterText(
      isHome
        ? "Gift ideas and cash gifts, all in one link."
        : "A few things I’d love, if you’re looking for ideas.",
      p.accent,
      isHome ? 23 : 25,
      isHome ? 570 : 730,
      400,
    ),
    rasterText("wishfully.me", p.accent, 22, 300),
  ]);
  const place = (text: RasterText, x: number, y: number) =>
    picture(
      uri(text.data),
      x,
      y + Math.round(text.size * 0.2),
      text.width,
      text.height,
    );
  const ribbonAt = (x: number, y: number, w: number, angle: number) => {
    const h = w * 1.5;
    return `<g transform="rotate(${angle} ${x + w / 2} ${y + h / 2})">${picture(uri(ribbon), x, y, w, h)}</g>`;
  };
  const back = mix(p.medium, p.accent, 0.38);
  const content = isHome
    ? `${slab("parcel", 53, 62, 1084, 506, p.medium, back, p.accent, 18, 28)}
       <rect x="865" y="62" width="102" height="506" rx="4" fill="${p.accent}"/>
       <rect x="865" y="62" width="5" height="506" rx="2" fill="${mix(p.accent, p.medium, 0.65)}"/>
       ${ribbonAt(806, -151, 433, 8)}
       <g transform="rotate(-3 453 315)">${slab("paper", 89, 104, 704, 413, p.paper, p.highlight, p.accent, 10, 20)}${brand(124, 130, 246)}${place(label, 135, 231)}${place(note, 136, 443)}</g>${place(domain, 106, 548)}`
    : `<g transform="rotate(3 544 315)">${slab("back", 74, 74, 1027, 492, p.medium, back, p.accent, 13, 24)}</g>
       <g transform="rotate(-3 544 315)">${slab("paper", 67, 58, 1027, 492, p.paper, p.highlight, p.accent, 10, 24)}${brand(109, 94, 250)}${place(label, 118, 195)}${place(note, 118, 443)}${place(domain, 118, 511)}</g>${ribbonAt(863, -166, 409, 18)}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><defs>
    <filter id="shadow" x="-20%" y="-30%" width="150%" height="170%"><feDropShadow dx="8" dy="13" stdDeviation="6" flood-color="${p.accent}" flood-opacity=".33"/></filter>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="93" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>
    </defs><rect width="1200" height="630" fill="${p.accent}"/>${content}`;
}

async function render(design: Design, title: string, theme: WishlistTheme) {
  const p = wishlistThemes[theme];
  const [background, heading] = await Promise.all([
    artwork(design, theme),
    fittedTitle(title, p.accent, design),
  ]);
  const home = design === "unwrapped";
  const titleImage = picture(
    uri(heading.data),
    home ? 128 : 109,
    (home ? 277 : 242) + Math.round(heading.size * 0.2),
    heading.width,
    heading.height,
  );
  const svg = `${background}<g transform="rotate(-3 ${home ? 453 : 544} 315)">${titleImage}</g></svg>`;
  return new Uint8Array(await sharp(Buffer.from(svg)).png().toBuffer());
}

export function renderHomepageShareImage() {
  return render(
    "unwrapped",
    "Make a wishlist.\nHelp them choose.",
    "wishfully",
  );
}

export function renderPersonalShareImage(title: string, theme: WishlistTheme) {
  const normalized = title.trim().replace(/\s+/gu, " ");
  if (
    !textLength(normalized) ||
    textLength(normalized) > textLimits.wishlistTitle
  )
    throw new Error("Invalid social preview title");
  return render("bow", normalized, theme);
}

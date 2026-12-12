import { isSpecialDesign } from "@/domain/special-designs";
import { renderSpecialStory } from "./special-story";
import "server-only";
import { join } from "node:path";
import {
  createCanvas,
  GlobalFonts,
  loadImage,
  Path2D as NativePath,
} from "@napi-rs/canvas";
import QRCode from "qrcode";
import { brandArtwork } from "@/components/brand-artwork";
import { drawStory } from "@/components/free-wishlist/story-layouts";
import type { StoryArtwork } from "@/components/free-wishlist/story-canvas";
import {
  storyDesigns,
  type StoryDesign,
  type StoryText,
} from "@/domain/story-designs";
import { wishlistThemes } from "@/components/free-wishlist/wishlist-theme";
import type { WishlistTheme } from "@/domain/wishlist-theme";

const names = ["gift", "heart", "seal", "envelope", "ribbon"] as const;
let loaded: Promise<StoryArtwork> | undefined;
function assets() {
  loaded ??= (async () => {
    if (
      !GlobalFonts.registerFromPath(
        join(process.cwd(), "src/app/fonts/nunito-og-regular.ttf"),
        "Wishfully Story",
      )
    )
      throw new Error("Story font unavailable");
    GlobalFonts.registerFromPath(
      join(process.cwd(), "src/app/fonts/libre-baskerville.ttf"),
      "Wishfully Serif",
    );
    GlobalFonts.registerFromPath(
      join(process.cwd(), "src/app/fonts/nunito-og-extrabold.ttf"),
      "Wishfully Story",
    );
    GlobalFonts.registerFromPath(
      join(process.cwd(), "src/app/fonts/notoemoji-variable.ttf"),
      "Wishfully Emoji",
    );
    const images = await Promise.all(
      names.map((name) =>
        loadImage(join(process.cwd(), "public", brandArtwork[name])),
      ),
    );
    // The painter uses the common Canvas2D image/context operations supported
    // by Skia and browsers. No DOM, remote image URL or user HTML is evaluated.
    return Object.fromEntries(
      names.map((name, index) => [name, images[index]]),
    ) as unknown as StoryArtwork;
  })().catch((error: unknown) => {
    loaded = undefined;
    throw error;
  });
  return loaded;
}
export async function renderStoryExport(
  design: StoryDesign,
  text: StoryText,
  theme: WishlistTheme,
  publicUrl: string,
  width = 1080,
) {
  return renderStory(design, text, theme, publicUrl, width, false);
}

/** A personalized proof, never a downloadable public-wishlist QR. */
export async function renderStoryPreview(
  design: StoryDesign,
  text: StoryText,
  theme: WishlistTheme,
) {
  return renderStory(
    design,
    text,
    theme,
    "Wishfully design preview. Sign in to download your Story.",
    432,
    true,
  );
}

async function renderStory(
  design: StoryDesign,
  text: StoryText,
  theme: WishlistTheme,
  qrContent: string,
  width: number,
  preview: boolean,
) {
  const artwork = await assets();
  if (isSpecialDesign(design))
    return renderSpecialStory(design, text, qrContent, width, preview);
  const qr = await loadImage(
    await QRCode.toBuffer(qrContent, {
      width: 512,
      margin: 4,
      errorCorrectionLevel: "M",
      color: { dark: "#000000ff", light: "#ffffff00" },
    }),
  );
  const canvas = createCanvas(width, (width * 16) / 9);
  const context = canvas.getContext("2d");
  context.scale(width / 1080, width / 1080);
  drawStory(
    context as unknown as CanvasRenderingContext2D,
    design,
    text,
    artwork,
    qr as unknown as HTMLCanvasElement,
    wishlistThemes[theme],
    {
      font: '"Wishfully Story", "Wishfully Emoji"',
      path: (value) => new NativePath(value) as unknown as Path2D,
    },
  );
  if (preview) {
    const { x, y, size, angle, cx, cy, offsetY } = storyDesigns.find(
      (option) => option.id === design,
    )!.qr;
    context.save();
    context.translate(cx, cy + offsetY);
    context.rotate((angle * Math.PI) / 180);
    context.translate(-cx, -cy);
    context.font = `800 ${Math.round(size * 0.12)}px "Wishfully Story"`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.lineWidth = 12;
    context.strokeStyle = "rgba(255, 255, 255, 0.85)";
    context.fillStyle = "rgba(80, 51, 63, 0.65)";
    context.strokeText("PREVIEW", x + size / 2, y + size / 2);
    context.fillText("PREVIEW", x + size / 2, y + size / 2);
    context.restore();
  }
  return canvas.encode("png");
}

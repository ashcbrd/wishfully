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
import type { StoryDesign, StoryText } from "@/domain/story-designs";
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
  const artwork = await assets();
  const qr = await loadImage(
    await QRCode.toBuffer(publicUrl, {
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
  return canvas.encode("png");
}

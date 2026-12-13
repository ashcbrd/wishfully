import { isSpecialDesign, type SpecialDesign } from "@/domain/special-designs";
import {
  storyDesigns,
  type StoryDesign,
  type StoryText,
} from "@/domain/story-designs";
import {
  createStoryPainter,
  type StoryArtwork,
  type StoryPainter,
} from "./story-canvas";
import type { WishlistPalette } from "./wishlist-theme";
import { illustratedStoryLayouts } from "./story-illustrated-layouts";
import { minimalStoryLayouts } from "./story-minimal-layouts";
import { freeStoryLayouts } from "./story-free-layouts";

const layouts = {
  ...illustratedStoryLayouts,
  ...minimalStoryLayouts,
  ...freeStoryLayouts,
} satisfies Record<
  Exclude<StoryDesign, SpecialDesign>,
  (paint: StoryPainter, text: StoryText) => void | (() => void)
>;

export function drawStory(
  context: CanvasRenderingContext2D,
  design: StoryDesign,
  text: StoryText,
  artwork: StoryArtwork,
  qr: HTMLCanvasElement,
  palette: WishlistPalette,
  environment?: { font: string; path: (value: string) => Path2D },
) {
  if (isSpecialDesign(design))
    throw new Error("Illustrated collection renders on the server.");
  const option = storyDesigns.find((item) => item.id === design)!;
  const painter = createStoryPainter(
    context,
    artwork,
    palette,
    option.qr,
    environment,
  );
  const foreground = layouts[design](painter, text);
  // Codes sit on the paper. A pocket can cover the inserted paper's lower edge;
  // export tests verify that every QR module and its quiet zone remain clear.
  painter.qr(qr);
  if (foreground) foreground();
}

import {
  storyDesigns,
  type StoryDesign,
  type StoryText,
} from "./story-designs";
import {
  createStoryPainter,
  type StoryArtwork,
  type StoryPainter,
} from "./story-canvas";
import type { WishlistPalette } from "./wishlist-theme";
import { illustratedStoryLayouts } from "./story-illustrated-layouts";
import { minimalStoryLayouts } from "./story-minimal-layouts";

const layouts = {
  ...illustratedStoryLayouts,
  ...minimalStoryLayouts,
} satisfies Record<StoryDesign, (paint: StoryPainter, text: StoryText) => void>;

export function drawStory(
  context: CanvasRenderingContext2D,
  design: StoryDesign,
  text: StoryText,
  artwork: StoryArtwork,
  qr: HTMLCanvasElement,
  palette: WishlistPalette,
) {
  const option = storyDesigns.find((item) => item.id === design)!;
  const painter = createStoryPainter(context, artwork, palette, option.qr);
  layouts[design](painter, text);
  // Last paint keeps every QR module and its quiet zone unobstructed.
  painter.qr(qr);
}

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
} satisfies Record<
  StoryDesign,
  (paint: StoryPainter, text: StoryText) => void | (() => void)
>;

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
  const foreground = layouts[design](painter, text);
  // Codes sit on the paper. A pocket can cover the inserted paper's lower edge;
  // export tests verify that every QR module and its quiet zone remain clear.
  painter.qr(qr);
  if (foreground) foreground();
}

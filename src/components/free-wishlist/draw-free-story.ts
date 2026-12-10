import { freeStoryLayouts } from "./story-free-layouts";
import { createStoryPainter, type StoryArtwork } from "./story-canvas";
import {
  storyDesigns,
  type StoryDesign,
  type StoryText,
} from "@/domain/story-designs";
import type { WishlistPalette } from "./wishlist-theme";

export function drawFreeStory(
  context: CanvasRenderingContext2D,
  design: StoryDesign,
  text: StoryText,
  artwork: StoryArtwork,
  qr: HTMLCanvasElement,
  palette: WishlistPalette,
) {
  if (!(design in freeStoryLayouts))
    throw new Error("Sign in to use this Story design.");
  const option = storyDesigns.find((item) => item.id === design)!;
  const painter = createStoryPainter(context, artwork, palette, option.qr);
  freeStoryLayouts[design as keyof typeof freeStoryLayouts](painter, text);
  painter.qr(qr);
}

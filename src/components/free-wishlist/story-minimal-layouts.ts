import type { MinimalStoryDesign, StoryText } from "./story-designs";
import type { WishlistPalette } from "./wishlist-theme";
import { storyRect, storyText, type StoryCanvas } from "./story-canvas";

/** Quiet compositions with reserved text boxes and an unobstructed public QR. */
export function drawMinimalStory(
  context: StoryCanvas,
  design: MinimalStoryDesign,
  text: StoryText,
  palette: WishlistPalette,
) {
  const colorNote = design === "color-note";
  const ink = colorNote ? palette.paper : palette.accent;
  const align = colorNote ? "left" : "center";

  storyRect(
    context,
    colorNote ? palette.accent : palette.paper,
    0,
    0,
    1080,
    1920,
  );
  if (colorNote) {
    // A single contrasting panel anchors the QR without ornamental frames.
    storyRect(context, palette.paper, 64, 1032, 952, 888, 40);
    storyRect(context, palette.soft, 128, 260, 64, 8, 4);
  }

  storyText(context, text.label, {
    x: 128,
    y: colorNote ? 326 : 340,
    width: 824,
    height: 92,
    size: 34,
    weight: 600,
    colour: ink,
    align,
  });
  storyText(context, text.headline, {
    x: 128,
    y: 474,
    width: 824,
    height: 360,
    size: colorNote ? 120 : 124,
    weight: 800,
    colour: ink,
    align,
    middle: !colorNote,
  });
  storyText(context, text.note, {
    x: 128,
    y: 876,
    width: 824,
    height: 120,
    size: 34,
    weight: 400,
    colour: ink,
    align,
  });
  storyText(context, "wishfully", {
    x: 128,
    y: 1738,
    width: 824,
    height: 58,
    size: 40,
    weight: 800,
    colour: palette.accent,
    align: "center",
  });
}

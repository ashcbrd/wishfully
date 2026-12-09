import {
  storyDesigns,
  type StoryDesign,
  type StoryText,
} from "./story-designs";
import {
  storyArt,
  storyLabel,
  storyLine,
  storyPaper,
  storyRect,
  storySpark,
  storyText,
  type StoryCanvas,
} from "./story-canvas";

import type { WishlistPalette } from "./wishlist-theme";
import { drawMinimalStory } from "./story-minimal-layouts";

type Artwork = Record<"gift" | "heart" | "seal" | "envelope", HTMLImageElement>;

function brand(context: StoryCanvas, colour: string, x = 128, y = 254) {
  storyText(context, "wishfully", {
    x,
    y,
    width: 360,
    height: 64,
    size: 48,
    weight: 800,
    colour,
  });
}

function drawWrappedNote(
  context: StoryCanvas,
  text: StoryText,
  artwork: Artwork,
  palette: WishlistPalette,
) {
  const {
    accent: wine,
    medium: blush,
    highlight: yellow,
    paper: ivory,
    soft: pink,
  } = palette;
  storyRect(context, blush, 0, 0, 1080, 1920);
  for (let y = -360; y < 2200; y += 156)
    storyLine(
      context,
      `${wine}1c`,
      [
        [0, y],
        [1080, y + 700],
      ],
      2,
    );
  storyPaper(context, wine, 46, 196, 972, 1520, 4, 22);
  storyPaper(context, ivory, 62, 182, 956, 1516, -2, 22);
  storyRect(context, wine, 860, 0, 100, 405);
  storyArt(context, artwork.gift, 674, 34, 430, 6);
  brand(context, wine);
  storyLabel(context, text.label, 128, 392, 480, wine, yellow);
  storyText(context, text.headline, {
    x: 128,
    y: 540,
    width: 802,
    height: 330,
    size: 116,
    colour: wine,
    weight: 800,
  });
  storyText(context, text.note, {
    x: 128,
    y: 894,
    width: 800,
    height: 112,
    size: 36,
    colour: wine,
    weight: 400,
  });
  storyPaper(context, pink, 112, 1120, 230, 220, -8, 10);
  storyText(context, "A little\nhint. A lot\nof love.", {
    x: 132,
    y: 1150,
    width: 190,
    height: 160,
    size: 36,
    colour: wine,
    weight: 500,
    middle: true,
  });
  storyLine(
    context,
    wine,
    [
      [200, 1390],
      [225, 1410],
      [298, 1410],
      [335, 1380],
    ],
    4,
  );
  storyLine(
    context,
    wine,
    [
      [308, 1380],
      [335, 1380],
      [335, 1406],
    ],
    4,
  );
  storyArt(context, artwork.heart, -70, 1488, 410, -18);
}

function drawLoveLetter(
  context: StoryCanvas,
  text: StoryText,
  artwork: Artwork,
  palette: WishlistPalette,
) {
  const { accent: wine, medium: blush, paper: ivory, soft: pink } = palette;
  storyRect(context, pink, 0, 0, 1080, 1920);
  storyPaper(context, wine, 62, 208, 956, 1500, -3, 22);
  storyPaper(context, ivory, 76, 204, 928, 1480, 2, 18);
  storyLine(
    context,
    `${wine}30`,
    [
      [120, 430],
      [960, 430],
    ],
    2,
  );
  storyArt(context, artwork.heart, 665, 74, 450, 14);
  brand(context, wine, 140, 282);
  storyLabel(context, text.label, 140, 398, 500, wine, pink);
  storyText(context, text.headline, {
    x: 140,
    y: 562,
    width: 800,
    height: 310,
    size: 112,
    colour: wine,
    weight: 800,
  });
  storyText(context, text.note, {
    x: 140,
    y: 912,
    width: 800,
    height: 112,
    size: 36,
    colour: wine,
    weight: 400,
  });
  storyText(context, "Good gifts\nstart with\na little\nhint.", {
    x: 710,
    y: 1144,
    width: 230,
    height: 310,
    size: 46,
    colour: wine,
    weight: 500,
  });
  storySpark(context, 835, 1500, 60, blush);
  storyArt(context, artwork.envelope, 625, 1640, 500, -14);
  storyArt(context, artwork.heart, -68, 1690, 260, -25);
}

function drawCelebration(
  context: StoryCanvas,
  text: StoryText,
  artwork: Artwork,
  palette: WishlistPalette,
) {
  const {
    accent: wine,
    medium: blush,
    highlight: yellow,
    paper: ivory,
    soft: pink,
  } = palette;
  storyRect(context, wine, 0, 0, 1080, 1920);
  storyLine(
    context,
    `${ivory}30`,
    [
      [82, 102],
      [998, 102],
      [998, 1796],
      [82, 1796],
      [82, 102],
    ],
    2,
  );
  brand(context, ivory, 128, 250);
  storySpark(context, 926, 275, 72, yellow);
  storySpark(context, 1010, 198, 30, blush);
  storyLabel(context, text.label, 128, 400, 822, wine, yellow);
  storyText(context, text.headline, {
    x: 128,
    y: 572,
    width: 824,
    height: 310,
    size: 120,
    colour: ivory,
    weight: 800,
  });
  storyText(context, text.note, {
    x: 128,
    y: 906,
    width: 824,
    height: 112,
    size: 36,
    colour: pink,
    weight: 400,
  });
  storyPaper(context, blush, 74, 1030, 932, 620, 3, 20);
  storyRect(context, ivory, 80, 1030, 920, 620, 20);
  storyLine(
    context,
    `${wine}50`,
    [
      [682, 1054],
      [682, 1626],
    ],
    3,
    [8, 12],
  );
  for (const x of [80, 1000]) {
    context.fillStyle = wine;
    context.beginPath();
    context.arc(x, 1340, 24, 0, Math.PI * 2);
    context.fill();
  }
  storyText(context, "GIFT\nIDEAS\nINSIDE", {
    x: 732,
    y: 1120,
    width: 222,
    height: 240,
    size: 52,
    colour: wine,
    weight: 800,
  });
  storyLine(
    context,
    wine,
    [
      [736, 1400],
      [938, 1400],
    ],
    2,
  );
  storyText(context, "A wishlist\nby me.\nFor you.", {
    x: 736,
    y: 1430,
    width: 202,
    height: 150,
    size: 30,
    colour: wine,
    weight: 400,
  });
  storyArt(context, artwork.gift, 725, 1610, 400, -10);
  storySpark(context, 150, 1744, 44, yellow);
}

function drawChristmas(
  context: StoryCanvas,
  text: StoryText,
  artwork: Artwork,
  palette: WishlistPalette,
) {
  const {
    accent: wine,
    medium: blush,
    highlight: yellow,
    paper: ivory,
  } = palette;
  storyRect(context, yellow, 0, 0, 1080, 1920);
  for (let x = -1920; x < 1250; x += 160)
    storyLine(
      context,
      `${ivory}88`,
      [
        [x, 0],
        [x + 1920, 1920],
      ],
      42,
    );
  storyPaper(context, wine, 58, 214, 964, 1520, -3, 22);
  storyPaper(context, ivory, 76, 200, 928, 1504, 1, 18);
  brand(context, wine, 142, 284);
  storyLine(
    context,
    wine,
    [
      [868, 0],
      [868, 200],
    ],
    6,
  );
  storyArt(context, artwork.seal, 714, 138, 300, 4);
  storyLabel(context, text.label, 142, 408, 540, wine, yellow);
  storyText(context, text.headline, {
    x: 142,
    y: 570,
    width: 796,
    height: 310,
    size: 114,
    colour: wine,
    weight: 800,
  });
  storyText(context, text.note, {
    x: 142,
    y: 908,
    width: 796,
    height: 112,
    size: 36,
    colour: wine,
    weight: 400,
  });
  storySpark(context, 158, 1190, 52, blush);
  storySpark(context, 928, 1430, 48, wine);
  storySpark(context, 934, 1508, 22, blush);
  storyArt(context, artwork.gift, -104, 1650, 440, -13);
  storyArt(context, artwork.heart, 800, 1700, 280, 12);
}

const layouts = {
  ribbon: drawWrappedNote,
  heart: drawLoveLetter,
  party: drawCelebration,
  merry: drawChristmas,
};

export function drawStory(
  context: StoryCanvas,
  design: StoryDesign,
  text: StoryText,
  artwork: Artwork,
  qr: HTMLImageElement,
  palette: WishlistPalette,
) {
  const wine = palette.accent;
  const option = storyDesigns.find((item) => item.id === design)!;
  if (option.style === "illustrated")
    layouts[option.id](context, text, artwork, palette);
  else drawMinimalStory(context, option.id, text, palette);
  const { left, top } = option.qr;
  storyRect(context, "#ffffff", left - 16, top - 16, 544, 544, 12);
  // The QR stays upright and unchanged, including its four-module quiet zone.
  context.imageSmoothingEnabled = false;
  context.drawImage(qr, left, top, 512, 512);
  storyText(context, "Scan my wishlist", {
    x: left - 10,
    y: top + 538,
    width: 532,
    height: 62,
    size: 32,
    align: "center",
    colour: wine,
  });
}

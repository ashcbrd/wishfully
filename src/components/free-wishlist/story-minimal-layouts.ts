import type { StoryPainter } from "./story-canvas";
import type { StoryText } from "./story-designs";

export const minimalStoryLayouts = {
  "quiet-wishes"(p: StoryPainter, { label, headline, note }: StoryText) {
    const { c, rect, brand, text, line, art } = p;
    rect(0, 0, 1080, 1920, c.p);
    brand(92, 285, c.a, "start");
    text(990, 283, "A LITTLE HINT", {
      size: 25,
      width: 460,
      align: "end",
      weight: 650,
      spacing: 3,
      max: 1,
    });
    text(92, 413, label, { size: 30, width: 885, weight: 550, max: 2 });
    text(82, 615, headline, {
      size: 163,
      width: 920,
      weight: 650,
      max: 3,
      leading: 1.01,
      spacing: -5,
    });
    line(92, 1008, 988, 1008, c.m, 2);
    text(92, 1115, note, {
      size: 32,
      width: 290,
      weight: 450,
      max: 6,
      leading: 1.35,
    });
    art("heart", 65, 1435, 220, -12);
    text(720, 1715, "SCAN TO OPEN MY WISHLIST", {
      size: 24,
      width: 570,
      align: "middle",
      weight: 650,
      spacing: 1.7,
      max: 1,
    });
  },
  "soft-arch"(p: StoryPainter, { label, headline, note }: StoryText) {
    const { c, rect, brand, text, shape, shadow, gradient } = p;
    rect(0, 0, 1080, 1920, c.s);
    brand(90, 285, c.a, "start");
    text(990, 285, label, {
      size: 28,
      width: 550,
      align: "end",
      weight: 550,
      max: 2,
      leading: 1.25,
    });
    shadow(
      () =>
        shape(
          "M121 390H959Q1015 390 1015 446V1558Q1015 1577 999 1594L899 1704Q883 1725 861 1725H121Q65 1725 65 1669V446Q65 390 121 390Z",
          c.p,
        ),
      "24",
    );
    text(140, 510, "A FEW THINGS I’D LOVE", {
      size: 24,
      width: 750,
      weight: 650,
      spacing: 2.6,
      max: 1,
    });
    text(130, 690, headline, {
      size: 126,
      width: 795,
      weight: 650,
      max: 2,
      leading: 1.04,
      spacing: -3.5,
    });
    text(140, 935, note, {
      size: 33,
      width: 745,
      weight: 450,
      max: 2,
      leading: 1.35,
    });
    text(530, 1705, "Scan to open my wishlist", {
      size: 28,
      width: 720,
      align: "middle",
      weight: 550,
      max: 1,
    });
    shape(
      "M855 1724Q914 1690 893 1624Q877 1561 948 1564L1015 1558Q1009 1583 999 1594L899 1704Q883 1724 855 1724Z",
      gradient(855, 1560, 1015, 1724, [c.s, c.p, c.s]),
    );
    shape(
      "M855 1724Q914 1690 893 1624Q877 1561 948 1564",
      undefined,
      c.a + "17",
      2,
    );
  },
  "little-heart"(p: StoryPainter, { label, headline, note }: StoryText) {
    const { c, rect, brand, text, shape, shadow, gradient } = p;
    rect(0, 0, 1080, 1920, c.a);
    brand(90, 285, c.p, "start");
    shape(
      "M785 -50C1000 130 655 110 626 299C614 379 545 391 540 445",
      undefined,
      c.m,
      24,
    );
    shadow(() =>
      shape(
        "M278 380H802Q828 380 846 402L921 493Q945 520 945 550V1670Q945 1725 890 1725H190Q135 1725 135 1670V550Q135 520 159 493L234 402Q252 380 278 380Z",
        c.p,
      ),
    );
    rect(470, 430, 140, 30, c.a, 15);
    // This ribbon is a closed-overlapping curve, drawn with rounded caps.
    const cord =
      "M540 445C540 396 615 392 626 299C641 207 462 208 491 306C512 374 612 377 626 299";
    shape(cord, undefined, c.a + "1f", 30);
    shape(cord, undefined, gradient(490, 210, 630, 445, [c.m, c.s, c.m]), 22);
    text(205, 600, label, {
      size: 28,
      width: 670,
      weight: 550,
      max: 2,
      leading: 1.3,
    });
    text(198, 770, headline, {
      size: 115,
      width: 680,
      weight: 650,
      max: 2,
      leading: 1.04,
      spacing: -3,
    });
    text(205, 1020, note, {
      size: 30,
      width: 660,
      weight: 450,
      max: 3,
      leading: 1.35,
    });
    text(540, 1715, "Scan for a few gift ideas", {
      size: 28,
      width: 670,
      align: "middle",
      weight: 550,
      max: 1,
    });
  },
  "after-hours"(p: StoryPainter, { label, headline, note }: StoryText) {
    const { c, rect, brand, text, line, image, tonalRibbon, qrFrame } = p;
    rect(0, 0, 1080, 1920, c.a);
    tonalRibbon(() => image("ribbon", 500, -280, 920, 1380, -24));
    brand(90, 285, c.p, "start");
    text(990, 283, "FROM ME, TO YOU", {
      size: 25,
      width: 550,
      color: c.p,
      align: "end",
      weight: 650,
      spacing: 2.5,
      max: 1,
    });
    text(90, 420, label, {
      size: 30,
      width: 900,
      color: c.p,
      weight: 550,
      max: 2,
    });
    text(82, 590, headline, {
      size: 153,
      width: 915,
      color: c.p,
      weight: 600,
      max: 3,
      leading: 1.02,
      spacing: -4,
    });
    text(90, 990, note, {
      size: 32,
      width: 820,
      color: c.p,
      weight: 450,
      max: 2,
      leading: 1.35,
    });
    qrFrame(() => {
      rect(365, 1090, 625, 625, c.s, 34);
      rect(345, 1060, 625, 645, c.p, 34);
      text(657, 1680, "OPEN MY WISHLIST", {
        size: 24,
        width: 560,
        align: "middle",
        weight: 650,
        spacing: 2,
        max: 1,
      });
    });
    text(90, 1550, "A little\nhint.", {
      size: 56,
      width: 210,
      color: c.p,
      weight: 600,
      max: 2,
      leading: 1.1,
      spacing: -1,
    });
    line(90, 1660, 260, 1660, c.m, 3);
  },
};

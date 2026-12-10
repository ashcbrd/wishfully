import type { StoryPainter } from "./story-canvas";
import type { StoryText } from "@/domain/story-designs";
export const freeStoryLayouts = {
  poster(p: StoryPainter, { label, headline, note }: StoryText) {
    const { c, rect, brand, text, art, rotate, qrFrame, shape } = p;
    rect(0, 0, 1080, 1920, c.a);
    for (let y = 0; y < 1920; y += 90) {
      rect(7, y, 18, 45, c.m, 9);
      rect(1055, y + 45, 18, 45, c.m, 9);
    }
    brand(90, 285, c.p, "start");
    text(990, 285, label, {
      size: 27,
      width: 560,
      color: c.p,
      weight: 600,
      align: "end",
      max: 2,
    });
    rotate(-5, 540, 615, () =>
      text(80, 435, headline, {
        size: 163,
        width: 920,
        color: c.p,
        weight: 800,
        max: 3,
        leading: 1.02,
        spacing: -5,
      }),
    );
    rotate(-7, 540, 880, () => {
      rect(-60, 835, 1200, 115, c.h, 30);
      text(540, 908, "GOOD GIFTS START WITH A LITTLE HINT", {
        size: 32,
        width: 1050,
        color: c.a,
        weight: 800,
        align: "middle",
        max: 1,
        spacing: 2,
      });
    });
    text(95, 1035, note, {
      size: 24,
      width: 850,
      color: c.p,
      weight: 450,
      max: 2,
      leading: 1.25,
    });
    art("gift", 500, 1130, 820, 12);
    qrFrame(() => {
      rect(75, 1140, 565, 620, c.p, 30);
      text(357, 1720, "THE WISHLIST IS HERE", {
        size: 24,
        width: 520,
        align: "middle",
        weight: 750,
        spacing: 2,
      });
    });
    shape(
      "M760 1095Q800 1160 665 1200M665 1200l10 -42M665 1200l43 -4",
      undefined,
      c.p,
      5,
    );
  },
  edit(p: StoryPainter, { label, headline, note }: StoryText) {
    const { c, rect, text, art, rotate, qrFrame, line } = p;
    rect(0, 0, 1080, 1920, c.p);
    text(90, 285, "THE WISH EDIT", {
      size: 30,
      width: 700,
      weight: 800,
      spacing: 5,
      max: 1,
    });
    text(990, 285, "BY WISHFULLY", {
      size: 22,
      width: 430,
      weight: 650,
      align: "end",
      max: 1,
      spacing: 3,
    });
    line(90, 325, 990, 325, c.a, 2);
    text(90, 395, label, { size: 34, width: 820, weight: 500, max: 2 });
    rotate(-4, 540, 710, () => {
      rect(130, 550, 800, 610, c.s, 32);
      line(180, 625, 880, 625, c.a, 1);
      line(180, 1060, 880, 1060, c.a, 1);
    });
    art("heart", 65, 385, 1040, 15);
    qrFrame(() => {
      rect(530, 1160, 520, 600, c.s, 30);
      rect(542, 1172, 496, 576, c.p, 23);
      text(790, 1715, "SCAN FOR MY WISHES", {
        size: 24,
        width: 480,
        align: "middle",
        weight: 750,
        spacing: 1,
      });
    });
    text(90, 1320, headline, {
      size: 82,
      width: 400,
      weight: 700,
      max: 3,
      leading: 1.04,
      spacing: -2,
    });
    text(90, 1570, note, {
      size: 29,
      width: 390,
      weight: 450,
      max: 4,
      leading: 1.3,
    });
    text(90, 1720, "A few good ideas, from me to you.", {
      size: 26,
      width: 900,
      weight: 550,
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
};

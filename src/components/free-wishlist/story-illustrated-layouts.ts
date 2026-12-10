import type { StoryPainter } from "./story-canvas";
import type { StoryText } from "@/domain/story-designs";

export const illustratedStoryLayouts = {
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
  unwrapped(p: StoryPainter, { label, headline, note }: StoryText) {
    const { c, rect, brand, text, image, qrFrame, shadow, shape, circle } = p;
    rect(0, 0, 1080, 1920, c.p);
    brand(92, 285, c.a, "start");
    text(990, 285, "01 / A LITTLE HINT", {
      size: 25,
      width: 520,
      color: c.a,
      weight: 650,
      align: "end",
      max: 1,
      spacing: 3,
    });
    text(86, 420, headline, {
      size: 119,
      width: 870,
      weight: 650,
      max: 3,
      leading: 1.04,
      spacing: -4,
    });
    image("ribbon", -350, 620, 1130, 1695, -18);
    text(655, 825, label, {
      size: 29,
      width: 325,
      weight: 750,
      max: 2,
      leading: 1.3,
    });
    text(655, 925, note, {
      size: 31,
      width: 325,
      weight: 450,
      max: 4,
      leading: 1.25,
    });
    qrFrame(() => {
      shadow(() =>
        shape(
          "M470 1150H924Q943 1150 956 1165L986 1198Q1000 1213 1000 1232V1737Q1000 1765 972 1765H458Q430 1765 430 1737V1178Q430 1150 470 1150Z",
          c.p,
        ),
      );
      circle(715, 1185, 12, c.a);
      text(715, 1730, "OPEN MY WISHLIST", {
        size: 23,
        width: 380,
        align: "middle",
        weight: 750,
        spacing: 2,
      });
    });
  },
  letter(p: StoryPainter, { label, headline, note }: StoryText) {
    const { c, rect, brand, text, art, qrFrame, shadow } = p;
    rect(0, 0, 1080, 1920, c.s);
    brand(90, 285, c.a, "start");
    text(980, 285, "A NOTE FOR YOU", {
      size: 25,
      width: 500,
      color: c.a,
      weight: 650,
      align: "end",
      max: 1,
      spacing: 3,
    });
    text(90, 330, label, { size: 31, width: 850, weight: 550, max: 2 });
    text(85, 470, headline, {
      size: 110,
      width: 890,
      weight: 650,
      max: 2,
      leading: 1.03,
      spacing: -4,
    });
    text(90, 670, note, {
      size: 34,
      width: 870,
      weight: 450,
      max: 2,
      leading: 1.3,
    });
    const envelope = (clip?: string) =>
      art("envelope", 30, 740, 1020, -2, clip);
    envelope();
    qrFrame(() => {
      shadow(() => rect(170, 770, 700, 850, c.p, 18), "1a");
    });
    // Trace the existing 1200px artwork's pocket lip and heart seal. Painting
    // this foreground after the QR puts the letter inside the envelope.
    return () =>
      envelope(
        "M92 520L108 550L465 766C465 749 488 732 513 729C542 720 566 732 580 749C597 732 623 719 649 726C668 728 684 741 694 757L1022 469L1120 1200H0Z",
      );
  },
  "ribbon-note"(p: StoryPainter, { label, headline, note }: StoryText) {
    const { c, rect, brand, text, image, qrFrame } = p;
    rect(0, 0, 1080, 1920, c.a);
    brand(90, 285, c.p, "start");
    text(990, 285, label, {
      size: 27,
      width: 560,
      color: c.p,
      weight: 550,
      align: "end",
      max: 2,
    });
    text(90, 420, headline, {
      size: 120,
      width: 900,
      color: c.p,
      weight: 650,
      max: 2,
      leading: 1.04,
      spacing: -4,
    });
    text(90, 690, note, {
      size: 35,
      width: 860,
      color: c.p,
      weight: 450,
      max: 2,
      leading: 1.3,
    });
    image("ribbon", -180, 700, 1390, 2085, -15);
    qrFrame(() => {
      rect(200, 1005, 680, 745, c.p, 40);
      text(540, 1070, "A FEW THINGS I’D LOVE", {
        size: 27,
        width: 610,
        align: "middle",
        weight: 700,
        spacing: 2,
        max: 1,
      });
      text(540, 1700, "Open my wishlist", {
        size: 31,
        width: 610,
        align: "middle",
        weight: 650,
        max: 1,
      });
    });
  },
  "sunny-parcel"(p: StoryPainter, { label, headline, note }: StoryText) {
    const { c, rect, brand, text, art, qrFrame } = p;
    rect(0, 0, 1080, 1920, c.h);
    brand(90, 285, c.a, "start");
    text(990, 285, "A LITTLE POINTER", {
      size: 25,
      width: 520,
      weight: 650,
      align: "end",
      max: 1,
      spacing: 3,
    });
    text(90, 335, label, { size: 31, width: 880, weight: 550, max: 2 });
    text(85, 490, headline, {
      size: 123,
      width: 890,
      weight: 650,
      max: 2,
      leading: 1.04,
      spacing: -4,
    });
    text(90, 765, note, {
      size: 35,
      width: 870,
      weight: 450,
      max: 2,
      leading: 1.3,
    });
    art("gift", -220, 825, 1200, -12);
    qrFrame(() => {
      rect(425, 1020, 600, 710, c.p, 36);
      text(725, 1072, "MY WISHLIST", {
        size: 25,
        width: 550,
        align: "middle",
        weight: 750,
        spacing: 2,
      });
      text(725, 1670, "A hint, from me to you.", {
        size: 29,
        width: 550,
        align: "middle",
        weight: 600,
        max: 1,
      });
    });
  },
  "heart-note"(p: StoryPainter, { label, headline, note }: StoryText) {
    const { c, rect, brand, text, art, qrFrame, shape } = p;
    rect(0, 0, 1080, 1920, c.p);
    brand(90, 285, c.a, "start");
    text(90, 355, label, { size: 31, width: 830, weight: 550, max: 2 });
    text(85, 530, headline, {
      size: 115,
      width: 880,
      weight: 650,
      max: 2,
      leading: 1.04,
      spacing: -4,
    });
    text(90, 790, note, {
      size: 33,
      width: 420,
      weight: 450,
      max: 3,
      leading: 1.3,
    });
    art("heart", 505, 650, 640, 14);
    qrFrame(() => {
      rect(155, 985, 800, 790, c.s, 38);
      rect(125, 1010, 800, 745, c.p, 32);
      shape(
        "M157 1010H893Q925 1010 925 1042V1723Q925 1755 893 1755H157Q125 1755 125 1723V1042Q125 1010 157 1010Z",
        undefined,
        c.m,
        3,
      );
      text(525, 1080, "SIGNED WITH LOVE", {
        size: 27,
        width: 650,
        align: "middle",
        weight: 750,
        spacing: 2,
      });
      text(525, 1695, "Scan my wishlist", {
        size: 31,
        width: 700,
        align: "middle",
        weight: 650,
        max: 1,
      });
    });
  },
  keepsake(p: StoryPainter, { label, headline, note }: StoryText) {
    const { c, rect, brand, text, art, rotate } = p;
    rect(0, 0, 1080, 1920, c.s);
    brand(90, 285, c.a, "start");
    text(990, 285, "FOR MY PEOPLE", {
      size: 25,
      width: 550,
      weight: 650,
      align: "end",
      max: 1,
      spacing: 3,
    });
    rotate(3, 540, 1000, () => rect(115, 390, 855, 1300, c.a, 40));
    rect(90, 360, 850, 1360, c.p, 40);
    text(150, 490, label, { size: 29, width: 545, weight: 650, max: 2 });
    text(145, 670, headline, {
      size: 103,
      width: 690,
      weight: 650,
      max: 2,
      leading: 1.04,
      spacing: -3,
    });
    text(150, 950, note, {
      size: 32,
      width: 710,
      weight: 450,
      max: 3,
      leading: 1.3,
    });
    text(515, 1695, "A few wishes, all in one place.", {
      size: 29,
      width: 740,
      align: "middle",
      weight: 600,
      max: 1,
    });
    art("seal", 750, 340, 310, 14);
  },
};

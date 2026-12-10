import type { StoryPainter } from "./story-canvas";
import type { StoryText } from "@/domain/story-designs";
export const freeStoryLayouts = {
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

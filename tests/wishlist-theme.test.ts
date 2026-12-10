import { expect, it } from "vitest";
import {
  wishlistThemeInput,
  wishlistAppearanceInput,
} from "../src/domain/free-wishlist";
import { wishlistThemes } from "../src/components/free-wishlist/wishlist-theme";

function luminance(hex: string) {
  const channels = hex
    .slice(1)
    .match(/../g)!
    .map((value) => {
      const channel = parseInt(value, 16) / 255;
      return channel <= 0.04045
        ? channel / 12.92
        : ((channel + 0.055) / 1.055) ** 2.4;
    });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

it("keeps text contrast above 4.5:1 on every palette's text-bearing surface", () => {
  for (const palette of Object.values(wishlistThemes)) {
    for (const surface of [
      palette.paper,
      palette.soft,
      palette.highlight,
      "#ffffff",
    ]) {
      expect(
        (luminance(surface) + 0.05) / (luminance(palette.accent) + 0.05),
        `${palette.name} on ${surface}`,
      ).toBeGreaterThanOrEqual(4.5);
    }
  }
});

it("accepts only palette IDs, never arbitrary CSS or raw color input", () => {
  for (const id of Object.keys(wishlistThemes))
    expect(wishlistThemeInput.parse(id)).toBe(id);
  for (const value of [
    null,
    "",
    "__proto__",
    "#ffffff",
    "url(https://example.test)",
    "ocean; color:red",
    { theme: "sage" },
  ]) {
    expect(wishlistThemeInput.safeParse(value).success).toBe(false);
  }
});

it("rejects arbitrary appearance payloads while accepting the available design combinations", () => {
  for (const theme of Object.keys(wishlistThemes)) {
    for (const cover of [
      "gifts",
      "hearts",
      "minimal",
      "keepsake",
      "journal",
      "evening",
    ]) {
      for (const layout of ["gallery", "list"]) {
        expect(
          wishlistAppearanceInput.safeParse({
            theme,
            cover,
            layout,
            show_prices: true,
            show_goals: true,
          }).success,
        ).toBe(true);
      }
    }
  }
  for (const value of [
    { theme: "sage", cover: "url(https://example.test)", layout: "list" },
    { theme: "sage", cover: "gifts", layout: "<script>" },
    { theme: "sage", cover: null, layout: "gallery" },
    { theme: "sage" },
  ])
    expect(
      wishlistAppearanceInput.safeParse({
        show_prices: true,
        show_goals: true,
        ...value,
      }).success,
    ).toBe(false);
});

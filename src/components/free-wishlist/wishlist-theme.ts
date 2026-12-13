import { isSpecialDesign, specialPalettes } from "@/domain/special-designs";
import type { CSSProperties } from "react";
import { wishlistThemes, type WishlistTheme } from "@/domain/wishlist-theme";
export { wishlistThemes, type WishlistPalette } from "@/domain/wishlist-theme";

export function wishlistThemeStyle(
  theme: WishlistTheme,
  cover?: string,
): CSSProperties {
  const palette =
    cover && isSpecialDesign(cover)
      ? specialPalettes[cover]
      : wishlistThemes[theme];
  return {
    "--accent": palette.accent,
    "--wishlist-soft": palette.soft,
    "--wishlist-medium": palette.medium,
    "--wishlist-highlight": palette.highlight,
    "--wishlist-paper": palette.paper,
  } as CSSProperties;
}

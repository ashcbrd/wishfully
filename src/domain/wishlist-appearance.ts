import type { WishlistTheme } from "./wishlist-theme";

export const wishlistCoverIds = ["gifts", "hearts", "minimal"] as const;
export const wishlistLayoutIds = ["gallery", "list"] as const;
type WishlistCover = (typeof wishlistCoverIds)[number];
export type WishlistLayout = (typeof wishlistLayoutIds)[number];
export type WishlistAppearanceSettings = {
  theme: WishlistTheme;
  cover: WishlistCover;
  layout: WishlistLayout;
  show_prices: boolean;
  show_goals: boolean;
};

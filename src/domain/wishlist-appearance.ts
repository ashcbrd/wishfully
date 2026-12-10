import type { WishlistTheme } from "./wishlist-theme";

// Keep the original three persisted IDs so existing links retain their choice.
export const wishlistCoverIds = [
  "gifts",
  "hearts",
  "minimal",
  "keepsake",
  "journal",
  "evening",
] as const;
export const wishlistLayoutIds = ["gallery", "list"] as const;
export type WishlistCover = (typeof wishlistCoverIds)[number];
export type WishlistLayout = (typeof wishlistLayoutIds)[number];
export type WishlistAppearanceSettings = {
  theme: WishlistTheme;
  cover: WishlistCover;
  layout: WishlistLayout;
  show_prices: boolean;
  show_goals: boolean;
};

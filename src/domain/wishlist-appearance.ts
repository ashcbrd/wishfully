import type { WishlistTheme } from "./wishlist-theme";

// Keep the original three persisted IDs so existing links retain their choice.
export const wishlistCoverIds = [
  "gifts",
  "hearts",
  "minimal",
  "keepsake",
  "journal",
  "evening",
  "velvet",
  "daydream",
  "conservatory",
  "christmas",
] as const;
export type WishlistCover = (typeof wishlistCoverIds)[number];
export type WishlistAppearanceSettings = {
  theme: WishlistTheme;
  cover: WishlistCover;
  show_prices: boolean;
  show_goals: boolean;
};

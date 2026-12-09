import "server-only";
import type { WishlistTheme } from "@/domain/wishlist-theme";
import { renderPersonalShareImage } from "@/server/social-preview";

// Only the public title and theme reach the renderer, never gifts or receiving details.
export function renderWishlistShareImage({
  title,
  theme,
}: {
  title: string;
  theme: WishlistTheme;
}) {
  return renderPersonalShareImage(title, theme);
}

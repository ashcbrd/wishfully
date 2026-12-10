import { z } from "zod";

export const reservedWishlistLinks = [
  "account",
  "admin",
  "api",
  "auth",
  "dashboard",
  "events",
  "fonts",
  "go",
  "guides",
  "i",
  "login",
  "manage",
  "new",
  "payments",
  "privacy",
  "recover",
  "reservations",
  "respond",
  "share-image",
  "w",
  "wishlist",
  "wishlists",
  "about",
  "blog",
  "contact",
  "help",
  "support",
  "terms",
  "settings",
  "signup",
  "signin",
  "signout",
  "logout",
  "register",
  "pricing",
  "premium",
  "status",
  "security",
  "legal",
  "www",
  "wishfully",
  "assets",
  "images",
  "static",
  "favicon",
  "robots",
  "sitemap",
  "manifest",
  "health",
  "verify",
  "oauth",
  "callback",
  "billing",
  "checkout",
  "download",
  "invite",
  "invitations",
] as const;

export const wishlistLinkInput = z
  .string()
  .trim()
  .toLowerCase()
  .min(3)
  .max(30)
  .regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/)
  .refine((value) => !reservedWishlistLinks.some((name) => name === value));

export function wishlistPublicPath(wishlist: {
  slug: string;
  custom_slug?: string | null;
}) {
  return wishlist.custom_slug
    ? "/" + wishlist.custom_slug
    : "/wishlists/" + wishlist.slug;
}

export function isCustomWishlistPath(path: string) {
  if (!path.startsWith("/")) return false;
  const name = path.slice(1);
  const parsed = wishlistLinkInput.safeParse(name);
  return parsed.success && parsed.data === name;
}

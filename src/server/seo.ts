import "server-only";
import type { Metadata } from "next";
import { createHash } from "node:crypto";
import { isCustomWishlistPath } from "@/domain/wishlist-link";
import { guides } from "@/content/guides";
import type { WishlistTheme } from "@/domain/wishlist-theme";

export const marketingPaths = [
  "/",
  "/guides",
  ...guides.map((guide) => "/guides/" + guide.slug),
];

/** Only a configured HTTPS origin may appear in canonical and social URLs. */
export function publicOrigin() {
  try {
    const url = new URL(process.env.APP_ORIGIN ?? "");
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash ||
      /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(url.hostname)
    )
      return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function searchEnabled() {
  return process.env.SEARCH_INDEXING === "true" && publicOrigin() !== null;
}

export function pageMetadata({
  title,
  description,
  path,
  marketing = false,
  wishlistPreview,
}: {
  title: string;
  description: string;
  path?: string;
  marketing?: boolean;
  wishlistPreview?: { title: string; theme: WishlistTheme; slug?: string };
}): Metadata {
  const base = publicOrigin();
  const { url, imagePath, personalPreview } = previewLocation();
  function previewLocation() {
    const customPath =
      path?.startsWith("/") &&
      wishlistPreview?.slug &&
      /^[a-f0-9]{36}$/.test(wishlistPreview.slug) &&
      isCustomWishlistPath(path);
    const publicPath =
      path &&
      (marketingPaths.includes(path) ||
        path === "/wishlists/new" ||
        customPath ||
        /^\/wishlists\/[a-f0-9]{36}$/.test(path));
    const url = base && publicPath ? new URL(path!, base).href : undefined;
    const personalPreview =
      (/^\/wishlists\/[a-f0-9]{36}$/.test(path ?? "") || customPath) &&
      wishlistPreview;
    // Version only public presentation fields. Never put the title or credentials in URLs.
    const imagePath = personalPreview
      ? `${customPath ? "/wishlists/" + wishlistPreview!.slug : path}/share-image?v=${createHash(
          "sha256",
        )
          .update(
            JSON.stringify([3, personalPreview.title, personalPreview.theme]),
          )
          .digest("hex")
          .slice(0, 16)}`
      : "/share-image?v=20261210-unwrapped-v3";

    return { url, imagePath, personalPreview };
  }
  const image = base ? base + imagePath : undefined;
  const index = Boolean(
    marketing && path && marketingPaths.includes(path) && searchEnabled(),
  );
  return {
    title,
    description,
    robots: { index, follow: index },
    ...(url ? { alternates: { canonical: url } } : {}),
    ...(url && image
      ? {
          openGraph: {
            title,
            description,
            url,
            siteName: "Wishfully",
            type: "website",
            locale: "en_PH",
            images: [
              {
                url: image,
                secureUrl: image,
                type: "image/png",
                width: 1200,
                height: 630,
                alt: personalPreview
                  ? `Here’s my wishlist: ${personalPreview.title}`
                  : "Wishfully. Make a wishlist. Help them choose a gift.",
              },
            ],
          },
          twitter: {
            card: "summary_large_image",
            title,
            description,
            images: [image],
          },
        }
      : {}),
  };
}

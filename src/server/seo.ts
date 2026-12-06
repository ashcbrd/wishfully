import "server-only";
import type { Metadata } from "next";
import { guides } from "@/content/guides";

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
}: {
  title: string;
  description: string;
  path?: string;
  marketing?: boolean;
}): Metadata {
  const base = publicOrigin();
  const publicPath =
    path &&
    (marketingPaths.includes(path) ||
      path === "/wishlists/new" ||
      /^\/wishlists\/[a-f0-9]{36}$/.test(path));
  const url = base && publicPath ? new URL(path!, base).href : undefined;
  const image = base ? base + "/share-image" : undefined;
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
                width: 1200,
                height: 630,
                alt: "Wishfully. The gifts you’d love. One wishlist to share.",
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

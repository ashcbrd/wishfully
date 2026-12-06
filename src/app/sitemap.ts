import type { MetadataRoute } from "next";
import { marketingPaths, publicOrigin, searchEnabled } from "@/server/seo";
export const dynamic = "force-dynamic";
export default function sitemap(): MetadataRoute.Sitemap {
  return searchEnabled()
    ? marketingPaths.map((path) => ({
        url: new URL(path, publicOrigin()!).href,
      }))
    : [];
}

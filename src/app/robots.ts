import type { MetadataRoute } from "next";
import { publicOrigin, searchEnabled } from "@/server/seo";
export const dynamic = "force-dynamic";
export default function robots(): MetadataRoute.Robots {
  // Crawlers must be able to read noindex on personal and staging pages.
  // Private editing credentials are never included in sitemap entries.
  return {
    rules: { userAgent: "*", allow: "/" },
    ...(searchEnabled() ? { sitemap: publicOrigin() + "/sitemap.xml" } : {}),
  };
}

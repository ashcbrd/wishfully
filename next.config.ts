import type { NextConfig } from "next";
import { profileImageHosts } from "./src/domain/profile";
const config: NextConfig = {
  poweredByHeader: false,
  deploymentId: process.env.NEXT_DEPLOYMENT_ID,
  output: "standalone",
  serverExternalPackages: ["@napi-rs/canvas"],
  outputFileTracingIncludes: {
    "/api/wishlist-story/*": [
      "./src/app/fonts/nunito-og-*.ttf",
      "./src/app/fonts/notoemoji-variable.ttf",
      "./src/app/fonts/libre-baskerville.ttf",
      "./public/artwork/collection/*.webp",
    ],
  },
  // Only bundled artwork and public Google avatars may enter this cache.
  // Uploaded gift photos and payment QRs must reauthorize every request.
  images: {
    remotePatterns: profileImageHosts.map((hostname) => ({
      protocol: "https" as const,
      hostname,
      port: "",
      pathname: "/**",
    })),
    localPatterns: ["/artwork/**", "/brand/**", "/hero/**", "/samples/**"].map(
      (pathname) => ({ pathname, search: "" }),
    ),
  },
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          ...(process.env.NODE_ENV === "production"
            ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }]
            : []),
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
    ];
  },
};
export default config;

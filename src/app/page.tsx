import { HomeHero } from "@/components/home/home-hero";
import { eventsEnabled } from "@/domain/launch";
import { pageMetadata } from "@/server/seo";

export function generateMetadata() {
  return {
    ...pageMetadata({
      title: eventsEnabled
        ? "Wishlists and event invitations | Wishfully"
        : "Free Online Wishlist with Links & QR Codes | Wishfully",
      description:
        "Show family and friends what you’d love. Make a free wishlist with gift ideas, store links and cash gifts. Share by link or QR code. No account needed.",
      path: "/",
      marketing: true,
    }),
    verification: { google: process.env.GOOGLE_SITE_VERIFICATION || undefined },
  };
}

export default function Home() {
  return <HomeHero />;
}

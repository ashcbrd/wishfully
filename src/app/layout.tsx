import { eventsEnabled } from "@/domain/launch";
import type { Metadata } from "next";
import localFont from "next/font/local";
import { AppFrame } from "@/components/app-frame";
import { readNavigationProfile } from "@/server/navigation-profile";
import "./style.css";
import "@/components/controls/controls.css";
const nunito = localFont({
  src: "./fonts/nunito-variable.woff2",
  variable: "--font-wishfully",
  weight: "200 1000",
  style: "normal",
  display: "swap",
  fallback: ["Arial", "sans-serif"],
});
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: eventsEnabled
    ? "Wishfully | Share wishlists and event invitations"
    : "Wishfully | Free online wishlists",
  description: eventsEnabled
    ? "Create a free wishlist with gift ideas and store links. Share by link or QR code. For events, create invitations with RSVP and an optional wishlist."
    : "Show family and friends what you’d love. Make a free wishlist with gift ideas, store links and cash gifts. Share by link or QR code. No account needed.",
  robots: { index: false, follow: false },
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await readNavigationProfile();
  return (
    <html lang="en" className={nunito.variable}>
      <body>
        <AppFrame profile={profile}>{children}</AppFrame>
      </body>
    </html>
  );
}

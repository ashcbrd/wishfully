import { eventsEnabled } from "@/domain/launch";
import type { Metadata } from "next";
import { AppFrame } from "@/components/app-frame";
import "./style.css";
import "@/components/controls/controls.css";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: eventsEnabled
    ? "Wishfully | Share wishlists and event invitations"
    : "Wishfully | Share gifts you’d love and cash gift ideas",
  description: eventsEnabled
    ? "Create a free wishlist with gift ideas and store links. Share by link or QR code. For events, create invitations with RSVP and an optional wishlist."
    : "Create a free wishlist with gift ideas, store links and cash gifts with your wallet or bank QR. Share one link or QR code. No account needed.",
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AppFrame>{children}</AppFrame>{" "}
      </body>
    </html>
  );
}

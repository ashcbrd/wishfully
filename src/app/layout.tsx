import type { Metadata } from "next";
import { AppFrame } from "@/components/app-frame";
import "./style.css";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Wishfully | Invitations and wishlists",
  description:
    "Invite everyone you love. Share your wishlist with the guests you choose, with no guest sign-up needed.",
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

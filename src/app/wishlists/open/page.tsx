import { PrivateWishlistOpener } from "./opener";
export const metadata = {
  title: "Open your private wishlist | Wishfully",
  robots: { index: false, follow: false },
};
export default function OpenWishlist() {
  return <PrivateWishlistOpener />;
}

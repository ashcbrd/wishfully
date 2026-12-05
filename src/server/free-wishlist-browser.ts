import "server-only";
import { cookies } from "next/headers";
import { validToken } from "./credentials";
const cookieName =
  process.env.NODE_ENV === "production"
    ? "__Host-free_wishlist_edit"
    : "free_wishlist_edit";
export async function rememberFreeWishlist(credential: string) {
  (await cookies()).set(cookieName, credential, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 86400,
  });
}
export async function lastFreeWishlist() {
  const value = (await cookies()).get(cookieName)?.value;
  return value && validToken(value) ? value : null;
}

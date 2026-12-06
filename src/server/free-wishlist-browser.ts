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
const claimCookie = cookieName + "_claim";
export async function pendingWishlistClaim() {
  const value = (await cookies()).get(claimCookie)?.value;
  return value && validToken(value) ? value : null;
}
export async function setWishlistClaim(credential: string | null) {
  (await cookies()).set(claimCookie, credential ?? "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: credential ? 3600 : 0,
  });
}

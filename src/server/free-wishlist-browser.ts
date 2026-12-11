import "server-only";
import { cookies } from "next/headers";
import { validToken } from "./credentials";
const cookieName =
  process.env.NODE_ENV === "production"
    ? "__Host-free_wishlist_edit"
    : "free_wishlist_edit";
export async function rememberFreeWishlist(credential: string, id?: string) {
  const jar = await cookies();
  if (id) {
    const prior = jar
      .getAll()
      .filter(
        ({ name }) =>
          name.startsWith(cookieName + "_") &&
          /[a-f0-9-]{36}$/.test(name) &&
          name !== editorCookie(id),
      );
    for (const old of prior.slice(0, Math.max(0, prior.length - 9)))
      jar.set(old.name, "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
  }
  if (id)
    jar.set(editorCookie(id), credential, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 30 * 86400,
    });
  jar.set(cookieName, credential, {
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

function editorCookie(id: string) {
  if (!/^[a-f0-9-]{36}$/.test(id)) throw new Error("Invalid wishlist ID");
  return cookieName + "_" + id;
}
export async function editorCredential(id: string) {
  if (!/^[a-f0-9-]{36}$/.test(id)) return null;
  const value = (await cookies()).get(editorCookie(id))?.value;
  return value && validToken(value) ? value : null;
}

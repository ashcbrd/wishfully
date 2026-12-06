import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";
import { encrypt, decrypt, digest } from "./credentials";
import {
  pendingWishlistClaim,
  setWishlistClaim,
} from "./free-wishlist-browser";
import { wishlistAccount } from "./free-wishlists";
import { service } from "./service";
import { ActionError } from "./result";

const cookieName =
  process.env.NODE_ENV === "production"
    ? "__Host-wishlist_auth"
    : "wishlist_auth";
const challenge = z.object({ email: z.email(), expires: z.number() });
export async function saveWishlistEmail(email: string | null) {
  (await cookies()).set(
    cookieName,
    email
      ? encrypt(JSON.stringify({ email, expires: Date.now() + 600000 }))
      : "",
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: email ? 600 : 0,
    },
  );
}
export async function wishlistEmail() {
  const value = (await cookies()).get(cookieName)?.value;
  if (!value) return null;
  try {
    const parsed = challenge.parse(JSON.parse(decrypt(value)));
    return parsed.expires > Date.now() ? parsed.email : null;
  } catch {
    return null;
  }
}

/** Only the private edit capability can link a list. Public URLs never prove ownership. */
export async function claimWishlist(credential: string) {
  const user = await wishlistAccount();
  if (!user)
    throw new ActionError("Sign in to save this wishlist to your account.");
  const { data, error } = await service().rpc("claim_free_wishlist", {
    credential: digest(credential),
    account_owner: user.id,
  });
  if (error)
    throw new ActionError(
      "This wishlist could not be saved to this account. It may already belong to another account, or it may be unavailable.",
    );
  return "/wishlists/mine/" + data;
}
export async function finishWishlistSignIn() {
  const pending = await pendingWishlistClaim();
  if (!pending) return "/wishlists/mine";
  const path = await claimWishlist(pending);
  await setWishlistClaim(null);
  return path;
}

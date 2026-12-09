"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { ownedFreeWishlist, wishlistAccount } from "@/server/free-wishlists";
import {
  pendingWishlistClaim,
  setWishlistClaim,
} from "@/server/free-wishlist-browser";
import { claimWishlist } from "@/server/wishlist-auth";
import { cancelGoogleSignIn } from "@/server/google-auth";
import { limit } from "@/server/service";
import { validToken } from "@/server/credentials";
import { attempt, ActionError } from "@/server/result";
import type { Result } from "@/app/forms";

export async function saveWishlistToAccount(credential: string) {
  const result = await attempt(async () => {
    await limit("wishlist-claim", 20);
    if (!validToken(credential) || !(await ownedFreeWishlist(credential)))
      throw new ActionError("This private editing link is unavailable.");
    if (await wishlistAccount()) {
      const path = await claimWishlist(credential);
      revalidatePath("/wishlists/mine", "layout");
      return { link: path };
    }
    await setWishlistClaim(credential);
    return { link: "/login" };
  });
  if (result.link) redirect(result.link);
  return result;
}
export async function cancelWishlistSignIn(): Promise<Result> {
  const pending = await pendingWishlistClaim();
  await setWishlistClaim(null);
  await cancelGoogleSignIn();
  return redirect(pending ? "/wishlists/edit/" + pending : "/wishlists/new");
}

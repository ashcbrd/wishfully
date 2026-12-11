"use server";
import { editableWishlist } from "@/server/free-wishlists";
import { rememberFreeWishlist } from "@/server/free-wishlist-browser";
import { limit } from "@/server/service";
import { validToken } from "@/server/credentials";
import { attempt, ActionError } from "@/server/result";

export async function openPrivateWishlist(token: string) {
  return attempt(async () => {
    await limit("free-wishlist-open", 60);
    if (!validToken(token))
      throw new ActionError("This private editing link is invalid.");
    const owner = await editableWishlist({ token });
    if (!owner)
      throw new ActionError(
        "This wishlist is unavailable. Sign in if you saved it to an account.",
      );
    await rememberFreeWishlist(token, owner.wishlist.id);
    return {
      link: owner.wishlist.account_linked
        ? "/wishlists/mine/" + owner.wishlist.id
        : "/wishlists/edit/" + owner.wishlist.id,
    };
  });
}

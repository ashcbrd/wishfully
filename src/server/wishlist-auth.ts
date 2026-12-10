import "server-only";
import { digest } from "./credentials";
import {
  pendingWishlistClaim,
  setWishlistClaim,
} from "./free-wishlist-browser";
import { wishlistAccount } from "./free-wishlists";
import { service } from "./service";
import { pendingDesignReturn, setDesignReturn } from "./design-return";
import { ActionError } from "./result";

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
  const destination = pending
    ? await claimWishlist(pending)
    : "/wishlists/mine";
  const designReturn = await pendingDesignReturn();
  await setWishlistClaim(null);
  await setDesignReturn(null);
  return designReturn ?? destination;
}

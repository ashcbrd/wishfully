"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  readFreeWishlist,
  editableWishlist,
  ownedFreeWishlist,
  wishlistAccount,
} from "@/server/free-wishlists";
import {
  pendingWishlistClaim,
  setWishlistClaim,
} from "@/server/free-wishlist-browser";
import { claimWishlist, finishWishlistSignIn } from "@/server/wishlist-auth";
import { cancelGoogleSignIn } from "@/server/google-auth";
import { limit } from "@/server/service";
import { validToken } from "@/server/credentials";
import { attempt, ActionError } from "@/server/result";
import { designIntent, type DesignIntent } from "@/domain/design-access";
import type { WishlistAccess } from "@/domain/free-wishlist";
import { pendingDesignReturn, setDesignReturn } from "@/server/design-return";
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
/** Resume a pending claim or design only after the server verifies the session. */
export async function continueWishlistSignIn(): Promise<Result> {
  const result = await attempt(async () => {
    await limit("wishlist-claim", 20);
    if (!(await wishlistAccount()))
      throw new ActionError("Sign in with Google to continue.");
    const path = await finishWishlistSignIn();
    revalidatePath("/", "layout");
    return { link: path };
  });
  if (result.link) redirect(result.link);
  return result;
}

export async function cancelWishlistSignIn(): Promise<Result> {
  const pending = await pendingWishlistClaim();
  const designReturn = await pendingDesignReturn();
  await setWishlistClaim(null);
  await setDesignReturn(null);
  await cancelGoogleSignIn();
  return redirect(
    pending
      ? "/wishlists/edit/" + pending
      : (designReturn?.split("?")[0] ?? "/wishlists/new"),
  );
}

/** A public link can return a visitor after sign-in, but never claim ownership. */
export async function unlockWishlistDesign(
  access: WishlistAccess | null,
  slug: string,
  intent: DesignIntent,
): Promise<Result> {
  return attempt(async () => {
    await limit("design-sign-in", 20, 600);
    const choice = designIntent.parse(intent);
    const editable = access ? await editableWishlist(access) : null;
    if (access && (!editable || editable.wishlist.slug !== slug))
      throw new ActionError("This wishlist is unavailable for editing.");
    if (
      !editable &&
      (choice.kind === "appearance" || !(await readFreeWishlist(slug)))
    )
      throw new ActionError("This wishlist is unavailable.");
    const target =
      choice.kind === "appearance"
        ? `/wishlists/mine/${editable!.wishlist.id}?appearance=${choice.design}`
        : `/wishlists/${slug}?story=${choice.design}`;
    if (await wishlistAccount()) {
      if (access && "token" in access) await claimWishlist(access.token);
      return { link: target };
    }
    await setWishlistClaim(access && "token" in access ? access.token : null);
    await setDesignReturn(target);
    return { link: "/login" };
  });
}

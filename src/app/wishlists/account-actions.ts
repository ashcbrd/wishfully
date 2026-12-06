"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/supabase";
import { z } from "zod";
import { ownedFreeWishlist, wishlistAccount } from "@/server/free-wishlists";
import {
  pendingWishlistClaim,
  setWishlistClaim,
} from "@/server/free-wishlist-browser";
import {
  finishWishlistSignIn,
  saveWishlistEmail,
  wishlistEmail,
  claimWishlist,
} from "@/server/wishlist-auth";
import { limit, consumeLimit } from "@/server/service";
import { emailDigest, validToken } from "@/server/credentials";
import { attempt, field, ActionError } from "@/server/result";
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
  await saveWishlistEmail(null);
  return redirect(pending ? "/wishlists/edit/" + pending : "/wishlists/new");
}
export async function requestWishlistCode(_: Result, form: FormData) {
  const result = await attempt(async () => {
    const parsed = z
      .email()
      .max(254)
      .safeParse(field(form, "email").trim().toLowerCase());
    if (!parsed.success) return { error: "Enter a valid email address." };
    await limit("wishlist-code-send", 10);
    await consumeLimit(
      "wishlist-code-email:" + emailDigest(parsed.data),
      5,
      3600,
    );
    const client = await db();
    const { error } = await client.auth.signInWithOtp({
      email: parsed.data,
      options: { shouldCreateUser: true },
    });
    if (error)
      return {
        error: "We couldn’t send a code. Please wait a moment and try again.",
      };
    await saveWishlistEmail(parsed.data);
    return { link: "/login/code" };
  });
  if (result.link) redirect(result.link);
  return result;
}
export async function verifyWishlistCode(_: Result, form: FormData) {
  const result = await attempt(async () => {
    const email = await wishlistEmail();
    if (!email)
      return { error: "This sign-in attempt expired. Request a new code." };
    const code = z
      .string()
      .regex(/^\d{6}$/)
      .safeParse(field(form, "code").trim());
    if (!code.success)
      return { error: "Enter the six-digit code from your email." };
    await limit("wishlist-code-verify", 30);
    await consumeLimit("wishlist-code-attempt:" + emailDigest(email), 10, 600);
    const client = await db();
    const { error } = await client.auth.verifyOtp({
      email,
      token: code.data,
      type: "email",
    });
    if (error)
      return {
        error:
          "That code is incorrect or expired. Check your latest email or request another code.",
      };
    await saveWishlistEmail(null);
    const path = await finishWishlistSignIn();
    revalidatePath("/", "layout");
    return { link: path };
  });
  if (result.link) redirect(result.link);
  return result;
}

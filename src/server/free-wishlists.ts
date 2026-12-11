import "server-only";
import { cache } from "react";
import { service } from "./service";
import { digest, validToken } from "./credentials";
import {
  wishlistAccess,
  type PublicWishlist,
  type EditableWishlist,
  type WishlistAccess,
} from "@/domain/free-wishlist";
import { db } from "@/lib/supabase";
import { ActionError } from "./result";
import { wishlistLinkInput } from "@/domain/wishlist-link";

export const readFreeWishlist = cache(
  async (slug: string): Promise<PublicWishlist | null> => {
    if (!/^[a-f0-9]{36}$/.test(slug)) return null;
    const { data, error } = await service().rpc("read_free_wishlist", {
      public_slug: slug,
    });
    if (error) throw new Error("Wishlist unavailable");
    return data;
  },
);
export async function ownedFreeWishlist(
  credential: string,
): Promise<EditableWishlist | null> {
  if (!validToken(credential)) return null;
  return readEditableWishlist(digest(credential));
}
async function readEditableWishlist(
  hash: string,
): Promise<EditableWishlist | null> {
  const { data, error } = await service().rpc("read_owned_free_wishlist", {
    credential: hash,
  });
  if (error) throw new Error("Wishlist unavailable");
  return data;
}

/** Verify with the auth server, never with client-supplied session metadata. */
export async function wishlistAccount() {
  const client = await db();
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) return null;
  const { data: active, error: accountError } = await service().rpc(
    "active_wishlist_account",
    { account_owner: data.user.id },
  );
  if (accountError) throw accountError;
  if (!active)
    throw new ActionError(
      "Your account is unavailable for wishlist changes. Check your email verification or account deletion settings.",
    );
  return data.user;
}

/** Account IDs are untrusted input. Resolve the private credential only after owner verification. */
export async function editableWishlist(input: WishlistAccess) {
  const parsed = wishlistAccess.safeParse(input);
  if (!parsed.success) return null;
  const access = parsed.data;
  let hash: string;
  if ("token" in access) hash = digest(access.token);
  else {
    const user = await wishlistAccount();
    if (!user) return null;
    const { data, error } = await service()
      .from("free_wishlists")
      .select("management_hash")
      .eq("id", access.id)
      .eq("owner_id", user.id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    hash = data.management_hash;
  }
  const wishlist = await readEditableWishlist(hash);
  if (
    wishlist &&
    "token" in access &&
    access.editorId &&
    access.editorId !== wishlist.id
  )
    return null;
  if (wishlist?.account_linked && "token" in access) {
    const user = await wishlistAccount();
    if (!user) return null;
    const { data, error } = await service()
      .from("free_wishlists")
      .select("id")
      .eq("id", wishlist.id)
      .eq("owner_id", user.id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
  }
  return wishlist ? { wishlist, hash } : null;
}

export async function accountWishlists(userId: string) {
  const { data, error } = await service()
    .from("free_wishlists")
    .select(
      "id,title,slug,theme,published_at,expires_at,free_wishlist_items(count)",
    )
    .eq("owner_id", userId)
    .is("blocked_at", null)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}
export const wishlistDate = (date: string) =>
  new Date(date).toLocaleString("en-PH", {
    timeZone: "Asia/Manila",
    dateStyle: "long",
    timeStyle: "short",
  }) + " (Philippine time)";

export const readCustomWishlist = cache(
  async (slug: string): Promise<PublicWishlist | null> => {
    const parsed = wishlistLinkInput.safeParse(slug);
    if (!parsed.success || parsed.data !== slug) return null;
    const { data, error } = await service().rpc("read_free_wishlist_link", {
      link_slug: slug,
    });
    if (error) throw new Error("Wishlist unavailable");
    return data;
  },
);

import "server-only";
import { cache } from "react";
import { service } from "./service";
import { digest, validToken } from "./credentials";
import type { FreeWishlist } from "@/domain/free-wishlist";

export const readFreeWishlist = cache(
  async (slug: string): Promise<FreeWishlist | null> => {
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
): Promise<FreeWishlist | null> {
  if (!validToken(credential)) return null;
  const { data, error } = await service().rpc("read_owned_free_wishlist", {
    credential: digest(credential),
  });
  if (error) throw new Error("Wishlist unavailable");
  return data;
}
export const wishlistDate = (date: string) =>
  new Date(date).toLocaleString("en-PH", {
    timeZone: "Asia/Manila",
    dateStyle: "long",
    timeStyle: "short",
  }) + " (Philippine time)";

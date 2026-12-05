"use server";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { freeGiftInput, freeWishlistInput } from "@/domain/free-wishlist";
import { digest, validToken } from "@/server/credentials";
import { service, limit } from "@/server/service";
import { ownedFreeWishlist, readFreeWishlist } from "@/server/free-wishlists";
import { rememberFreeWishlist } from "@/server/free-wishlist-browser";
import { encodeImage } from "@/server/images";
import { attempt, field } from "@/server/result";
import type { Result } from "../forms";

const stale = {
  error:
    "Your wishlist changed, expired or is unavailable. Refresh before trying again.",
};
async function owner(credential: string) {
  if (!validToken(credential)) throw new Error("Unavailable");
  const wishlist = await ownedFreeWishlist(credential);
  if (!wishlist) throw new Error("Unavailable");
  return wishlist;
}
function refreshWishlist(credential: string, slug: string) {
  revalidatePath("/wishlists/edit/" + credential);
  revalidatePath("/wishlists/" + slug);
}
export async function createFreeWishlist(
  credential: string,
  slug: string,
  _: Result,
  form: FormData,
) {
  const result = await attempt(async () => {
    if (!validToken(credential) || !/^[a-f0-9]{36}$/.test(slug))
      throw new Error("Invalid request");
    const parsed = freeWishlistInput.safeParse(Object.fromEntries(form));
    if (!parsed.success)
      return {
        error:
          "Add a wishlist name up to 120 characters and a message up to 1,000 characters.",
      };
    await limit("free-wishlist-create", 5);
    const { error } = await service().rpc("create_free_wishlist", {
      public_slug: slug,
      credential: digest(credential),
      list_title: parsed.data.title,
      list_message: parsed.data.message,
    });
    if (error) throw error;
    await rememberFreeWishlist(credential);
    return { link: "/wishlists/edit/" + credential };
  });
  if (result.link) redirect(result.link);
  return result;
}
export async function updateFreeWishlist(
  credential: string,
  revision: number,
  _: Result,
  form: FormData,
) {
  return attempt(async () => {
    await limit("free-wishlist-edit", 100);
    const wishlist = await owner(credential);
    const parsed = freeWishlistInput.safeParse(Object.fromEntries(form));
    if (!parsed.success)
      return { error: "Check your wishlist name and message lengths." };
    const { error } = await service().rpc("edit_free_wishlist", {
      credential: digest(credential),
      expected_revision: revision,
      list_title: parsed.data.title,
      list_message: parsed.data.message,
    });
    if (error) return stale;
    refreshWishlist(credential, wishlist.slug);
    return { success: "Wishlist details saved." };
  });
}
export async function saveFreeGift(
  credential: string,
  revision: number,
  gift: string,
  remove: boolean,
  _: Result,
  form: FormData,
) {
  return attempt(async () => {
    await limit("free-wishlist-gift", 120);
    const wishlist = await owner(credential);
    const parsed = freeGiftInput.safeParse(Object.fromEntries(form));
    if (!remove && !parsed.success)
      return {
        error:
          "Check the gift name, price and product link. Links must start with https:// and contain no login details.",
      };
    const { error } = await service().rpc("write_free_wishlist_item", {
      credential: digest(credential),
      expected_revision: revision,
      gift: z.uuid().parse(gift),
      patch: parsed.success ? parsed.data : {},
      remove_item: remove,
    });
    if (error)
      return {
        error:
          "Gift not saved. Refresh to check for changes, or remove a gift if you have reached the 30-gift limit.",
      };
    refreshWishlist(credential, wishlist.slug);
    return { success: remove ? "Gift removed." : "Gift saved." };
  });
}
export async function uploadFreeGiftImage(
  credential: string,
  revision: number,
  gift: string,
  _: Result,
  form: FormData,
) {
  return attempt(async () => {
    await limit("free-wishlist-upload", 20);
    const wishlist = await owner(credential);
    if (!wishlist.items.some((item) => item.id === gift))
      throw new Error("Unavailable");
    const encoded = await encodeImage(form.get("image"), {
      position: "centre",
      fit: "inside",
      maxBytes: 524288,
    });
    if (encoded.error) return { error: encoded.error };
    const c = service();
    const path = wishlist.id + "/" + randomUUID() + ".webp";
    const { data: mid, error: reserveError } = await c.rpc(
      "reserve_free_wishlist_image",
      {
        credential: digest(credential),
        expected_revision: revision,
        gift,
        media_path: path,
      },
    );
    if (reserveError || !mid) return stale;
    const { error: uploadError } = await c.storage
      .from("free-wishlist-media")
      .upload(path, encoded.bytes, {
        contentType: "image/webp",
        upsert: false,
      });
    const { error: finishError } = uploadError
      ? { error: uploadError }
      : await c.rpc("finish_free_wishlist_image", {
          credential: digest(credential),
          expected_revision: revision,
          gift,
          media_id: mid,
        });
    if (finishError) {
      // A lost RPC response can follow a committed write. Leave its manifest intact:
      // maintenance removes only unfinished uploads, never the active ready photo.
      if (!uploadError)
        return {
          error:
            "We couldn't confirm the photo was saved. Refresh to check before trying again.",
        };
      // Retain the manifest row until storage removal succeeds, so maintenance can retry.
      const { error: removeError } = await c.storage
        .from("free-wishlist-media")
        .remove([path]);
      if (!removeError)
        await c.from("free_wishlist_images").delete().eq("id", mid);
      else
        await c
          .from("free_wishlist_images")
          .update({ item_id: null })
          .eq("id", mid);
      return {
        error:
          "Photo not saved. Refresh and try again. Your previous photo is unchanged.",
      };
    }
    refreshWishlist(credential, wishlist.slug);
    return { success: "Gift photo saved." };
  });
}
export async function removeFreeGiftImage(
  credential: string,
  revision: number,
  gift: string,
) {
  return attempt(async () => {
    await limit("free-wishlist-edit", 100);
    const wishlist = await owner(credential);
    const { error } = await service().rpc("finish_free_wishlist_image", {
      credential: digest(credential),
      expected_revision: revision,
      gift: z.uuid().parse(gift),
      media_id: null,
    });
    if (error) return stale;
    refreshWishlist(credential, wishlist.slug);
    return { success: "Gift photo removed." };
  });
}
export async function deleteFreeWishlist(
  credential: string,
  _: Result,
  form: FormData,
) {
  return attempt(async () => {
    if (field(form, "confirm") !== "DELETE")
      return { error: "Type DELETE to permanently delete this wishlist." };
    await limit("free-wishlist-delete", 20);
    const wishlist = await owner(credential);
    const { error } = await service().rpc("delete_free_wishlist", {
      credential: digest(credential),
    });
    if (error) return stale;
    refreshWishlist(credential, wishlist.slug);
    return {
      success: "Wishlist deleted. Its public link is no longer available.",
    };
  });
}
export async function reportFreeWishlist(
  slug: string,
  _: Result,
  form: FormData,
) {
  return attempt(async () => {
    await limit("report", 5);
    const wishlist = await readFreeWishlist(slug);
    if (!wishlist) throw new Error("Unavailable");
    const reason = z
      .string()
      .trim()
      .min(1)
      .max(2000)
      .parse(field(form, "reason"));
    const { error } = await service()
      .from("reports")
      .insert({ free_wishlist_id: wishlist.id, reason });
    if (error) throw error;
    return { success: "Report submitted for review." };
  });
}

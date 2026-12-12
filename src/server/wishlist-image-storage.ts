import { mediaStorage } from "@/server/media";
import "server-only";
import { requirePaymentQrAccount } from "./wishlist-payment-access";
import { randomUUID } from "node:crypto";
import { service } from "./service";
import type { Result } from "@/app/forms";

/** Shared manifest/storage lifecycle for uploads and imported gift photos. */
export async function storeWishlistImage(
  wishlist: { id: string; credential: string },
  revision: number,
  gift: string,
  method: string | null,
  bytes: Buffer,
): Promise<Result> {
  if (method) await requirePaymentQrAccount();
  const c = service();
  const path = wishlist.id + "/" + randomUUID() + ".webp";
  const { data: mid, error: reserveError } = await c.rpc(
    "reserve_free_wishlist_image",
    {
      credential: wishlist.credential,
      expected_revision: revision,
      gift,
      media_path: path,
      payment_method: method,
    },
  );
  if (reserveError || !mid)
    return { error: "The wishlist changed before its photo could be saved." };
  const { error: uploadError } = await mediaStorage()
    .from("free-wishlist-media")
    .upload(path, bytes, {
      contentType: "image/webp",
      upsert: false,
    });
  const { error: finishError } = uploadError
    ? { error: uploadError }
    : await c.rpc("finish_free_wishlist_image", {
        credential: wishlist.credential,
        expected_revision: revision,
        gift,
        media_id: mid,
        payment_method: method,
      });
  if (finishError) {
    // A lost RPC response can follow a committed write. Leave its manifest intact:
    // maintenance removes only unfinished uploads, never the active ready photo.
    if (!uploadError)
      return {
        error:
          "We couldn't confirm the image was saved. Refresh to check before trying again.",
      };
    // Retain the manifest row until storage removal succeeds, so maintenance can retry.
    const { error: removeError } = await mediaStorage()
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
        "Image not saved. Refresh and try again. Your previous image is unchanged.",
    };
  }
  return {};
}

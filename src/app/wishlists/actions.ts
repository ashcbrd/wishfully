"use server";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  freeGiftInput,
  freeWishlistInput,
  paymentMethodInput,
} from "@/domain/free-wishlist";
import { digest, validToken } from "@/server/credentials";
import { service, limit } from "@/server/service";
import { ownedFreeWishlist, readFreeWishlist } from "@/server/free-wishlists";
import { rememberFreeWishlist } from "@/server/free-wishlist-browser";
import { encodeImage } from "@/server/images";
import { ActionError, attempt, field } from "@/server/result";
import type { Result } from "../forms";
import {
  giftValidationMessage,
  paymentValidationMessage,
} from "@/domain/wishlist-feedback";

const stale = {
  error:
    "This change couldn’t be saved. Reload your wishlist before trying again. An expired or deleted wishlist can’t be edited.",
};
async function owner(credential: string, revision?: number) {
  if (revision !== undefined) z.number().int().positive().parse(revision);
  const unavailable =
    "This editing link is no longer available. Check that you saved the full link. If the wishlist expired or was deleted, you’ll need to create a new one.";
  if (!validToken(credential)) throw new ActionError(unavailable);
  const wishlist = await ownedFreeWishlist(credential);
  if (!wishlist) throw new ActionError(unavailable);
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
          parsed.error.issues[0]?.path[0] === "message"
            ? "Shorten your message to 1,000 characters or fewer."
            : "Enter a wishlist name between 1 and 120 characters.",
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
    const wishlist = await owner(credential, revision);
    const parsed = freeWishlistInput.safeParse(Object.fromEntries(form));
    if (!parsed.success)
      return {
        error:
          parsed.error.issues[0]?.path[0] === "message"
            ? "Shorten your message to 1,000 characters or fewer."
            : "Enter a wishlist name between 1 and 120 characters.",
      };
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
    const wishlist = await owner(credential, revision);
    const parsed = freeGiftInput.safeParse(Object.fromEntries(form));
    if (!remove && !parsed.success)
      return {
        error: giftValidationMessage(parsed.error.issues[0]?.path[0]),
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
          error.message === "Gift limit reached"
            ? "Your wishlist has 30 gifts. Remove one before adding another."
            : "We couldn’t save this gift. Reload your wishlist and check the gift details before trying again.",
      };
    refreshWishlist(credential, wishlist.slug);
    return { success: remove ? "Gift removed." : "Gift saved." };
  });
}
export async function uploadFreeGiftImage(
  credential: string,
  revision: number,
  gift: string,
  method: string | null,
  _: Result,
  form: FormData,
) {
  return attempt(async () => {
    await limit("free-wishlist-upload", 20);
    const wishlist = await owner(credential, revision);
    const item = wishlist.items.find((item) => item.id === gift);
    if (
      !item ||
      (method
        ? item.kind !== "cash" ||
          !item.payment_methods.some((p) => p.id === method)
        : item.kind !== "item")
    )
      throw new Error("Unavailable");
    if (method && field(form, "visibility") !== "on")
      return {
        error:
          "Confirm that your payment QR can be shared with anyone who has your wishlist link.",
      };
    const encoded = await encodeImage(form.get("image"), {
      position: "centre",
      fit: "inside",
      maxBytes: 524288,
      paymentQr: Boolean(method),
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
        payment_method: method,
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
          "Image not saved. Refresh and try again. Your previous image is unchanged.",
      };
    }
    refreshWishlist(credential, wishlist.slug);
    return {
      success: method
        ? "Payment QR saved. Check it in your payment app before sharing."
        : "Gift photo saved.",
    };
  });
}
export async function removeFreeGiftImage(
  credential: string,
  revision: number,
  gift: string,
  method: string | null = null,
) {
  return attempt(async () => {
    await limit("free-wishlist-edit", 100);
    const wishlist = await owner(credential, revision);
    const { error } = await service().rpc("finish_free_wishlist_image", {
      credential: digest(credential),
      expected_revision: revision,
      gift: z.uuid().parse(gift),
      media_id: null,
      payment_method: method === null ? null : z.uuid().parse(method),
    });
    if (error) return stale;
    refreshWishlist(credential, wishlist.slug);
    return { success: method ? "Payment QR removed." : "Gift photo removed." };
  });
}
export async function savePaymentMethod(
  credential: string,
  revision: number,
  gift: string,
  method: string,
  remove: boolean,
  _: Result,
  form: FormData,
) {
  return attempt(async () => {
    await limit("free-wishlist-payment-method", 60);
    const wishlist = await owner(credential, revision);
    const parsed = paymentMethodInput.safeParse(Object.fromEntries(form));
    if (!remove && !parsed.success)
      return {
        error: paymentValidationMessage(parsed.error.issues[0]?.path[0]),
      };
    const { error } = await service().rpc(
      "write_free_wishlist_payment_method",
      {
        credential: digest(credential),
        expected_revision: revision,
        gift: z.uuid().parse(gift),
        method: z.uuid().parse(method),
        patch: parsed.success ? parsed.data : {},
        remove_method: remove,
      },
    );
    if (error)
      return {
        error:
          error.message === "Payment method limit"
            ? "This cash gift has three receiving methods. Remove one before adding another."
            : "We couldn’t save these receiving details. Reload your wishlist before trying again.",
      };
    refreshWishlist(credential, wishlist.slug);
    return {
      success: remove
        ? "Payment method removed."
        : "Payment details saved. You can now add a QR code.",
    };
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

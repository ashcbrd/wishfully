"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { textLimits } from "@/domain/text-limits";
import { isSpecialDesign } from "@/domain/special-designs";
import { designEntitlements } from "@/server/design-entitlements";
import { isFreeWishlistDesign } from "@/domain/design-access";
import {
  freeGiftInput,
  freeWishlistInput,
  wishlistEditorPath,
  wishlistAppearanceInput,
  wishlistGiftOrder,
  type WishlistAccess,
} from "@/domain/free-wishlist";
import { digest, validToken } from "@/server/credentials";
import { service, limit } from "@/server/service";
import {
  editableWishlist,
  readFreeWishlist,
  wishlistAccount,
} from "@/server/free-wishlists";
import { rememberFreeWishlist } from "@/server/free-wishlist-browser";
import { encodeImage } from "@/server/images";
import { storeWishlistImage } from "@/server/wishlist-image-storage";
import { requirePaymentQrAccount } from "@/server/wishlist-payment-access";
import { prepareWishlistPayment } from "@/server/wishlist-payment-input";
import { decodeImportedPhoto } from "@/server/imported-photo";
import { ActionError, attempt, field } from "@/server/result";
import type { Result } from "../forms";
import {
  giftValidationMessage,
  wishlistValidationMessage,
} from "@/domain/wishlist-feedback";

const stale = {
  error:
    "This change couldn’t be saved. Reload your wishlist before trying again. An expired or deleted wishlist can’t be edited.",
};
async function owner(access: WishlistAccess, revision?: number) {
  if (revision !== undefined) z.number().int().positive().parse(revision);
  const editable = await editableWishlist(access);
  if (!editable)
    throw new ActionError(
      "This wishlist is unavailable. Sign in to its account or use its saved private editing link. Expired or deleted wishlists cannot be edited.",
    );
  return { ...editable.wishlist, credential: editable.hash };
}
function refreshWishlist(access: WishlistAccess, slug: string) {
  revalidatePath(wishlistEditorPath(access));
  revalidatePath("/wishlists/mine", "layout");
  revalidatePath("/wishlists/" + slug);
}
export async function reorderWishlistGifts(
  access: WishlistAccess,
  revision: number,
  ids: string[],
): Promise<Result> {
  return attempt(async () => {
    await limit("free-wishlist-edit", 100);
    const wishlist = await owner(access, revision);
    const parsed = wishlistGiftOrder.safeParse(ids);
    if (!parsed.success) return { error: "Choose a valid gift order." };
    const { error } = await service().rpc("reorder_free_wishlist_items", {
      credential: wishlist.credential,
      expected_revision: revision,
      gift_ids: parsed.data,
    });
    if (error) return stale;
    refreshWishlist(access, wishlist.slug);
    return { success: "Gift order saved." };
  });
}
export async function saveWishlistAppearance(
  access: WishlistAccess,
  revision: number,
  _: Result,
  form: FormData,
) {
  return attempt(async () => {
    await limit("free-wishlist-edit", 100);
    const wishlist = await owner(access, revision);
    const parsed = wishlistAppearanceInput.safeParse({
      ...Object.fromEntries(form),
      show_prices: form.get("show_prices") === "on",
      show_goals: form.get("show_goals") === "on",
    });
    if (!parsed.success)
      return {
        error: "Choose an available cover and color palette.",
      };
    if (!wishlist.account_linked && !isFreeWishlistDesign(parsed.data.cover))
      return {
        error: "Save your wishlist to a free account to use this design.",
      };
    if (isSpecialDesign(parsed.data.cover)) {
      const account = await wishlistAccount();
      const access = await designEntitlements(account?.id);
      if (!access.unlocked.includes(parsed.data.cover))
        return {
          error:
            "This design is locked. Check your referral progress or Christmas availability.",
        };
    }
    const { error } = await service().rpc("set_free_wishlist_appearance", {
      credential: wishlist.credential,
      expected_revision: revision,
      palette: parsed.data.theme,
      cover_style: parsed.data.cover,
      display_prices: parsed.data.show_prices,
      display_goals: parsed.data.show_goals,
    });
    if (error) return stale;
    refreshWishlist(access, wishlist.slug);
    return {
      success: wishlist.published_at
        ? "Appearance saved. Your public wishlist now uses this design."
        : "Appearance saved to your draft.",
    };
  });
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
        error: wishlistValidationMessage(parsed.error.issues[0]?.path[0]),
      };
    await limit("free-wishlist-create", 5);
    const user = await wishlistAccount();
    const { data: id, error } = await service().rpc("create_free_wishlist", {
      public_slug: slug,
      credential: digest(credential),
      list_title: parsed.data.title,
      list_display_name: parsed.data.display_name,
      list_message: parsed.data.message,
      account_owner: user?.id ?? null,
      start_as_draft: true,
      return_source_slug: /^[a-f0-9]{36}$/.test(
        String(form.get("source_slug") ?? ""),
      )
        ? String(form.get("source_slug"))
        : null,
    });
    if (error) throw error;
    if (!user) await rememberFreeWishlist(credential, id);
    return {
      link:
        (user ? "/wishlists/mine/" + id : "/wishlists/edit/" + id) +
        "#add-gift",
    };
  });
  return result;
}
export async function updateFreeWishlist(
  access: WishlistAccess,
  revision: number,
  _: Result,
  form: FormData,
) {
  return attempt(async () => {
    await limit("free-wishlist-edit", 100);
    const wishlist = await owner(access, revision);
    const parsed = freeWishlistInput.safeParse(Object.fromEntries(form));
    if (!parsed.success)
      return {
        error: wishlistValidationMessage(parsed.error.issues[0]?.path[0]),
      };
    const { error } = await service().rpc("edit_free_wishlist", {
      credential: wishlist.credential,
      expected_revision: revision,
      list_title: parsed.data.title,
      list_display_name: parsed.data.display_name,
      list_message: parsed.data.message,
    });
    if (error) return stale;
    refreshWishlist(access, wishlist.slug);
    return { success: "Wishlist details saved." };
  });
}
export async function publishFreeWishlist(
  access: WishlistAccess,
  revision: number,
) {
  return attempt(async () => {
    await limit("free-wishlist-publish", 30);
    const wishlist = await owner(access, revision);
    if (!wishlist.items.length)
      return {
        error: "Add at least one gift before publishing your wishlist.",
      };
    const { error } = await service().rpc("publish_free_wishlist", {
      credential: wishlist.credential,
      expected_revision: revision,
    });
    if (error) return stale;
    refreshWishlist(access, wishlist.slug);
    return {
      success:
        "Your wishlist is published. You can now share its link or QR code.",
      focus: "wishlist-sharing",
    };
  });
}
export async function saveFreeGift(
  access: WishlistAccess,
  revision: number,
  gift: string,
  remove: boolean,
  _: Result,
  form: FormData,
) {
  return attempt(async () => {
    await limit("free-wishlist-gift", 120);
    const wishlist = await owner(access, revision);
    const parsed = freeGiftInput.safeParse(Object.fromEntries(form));
    if (!remove && !parsed.success)
      return {
        error: giftValidationMessage(parsed.error.issues[0]?.path[0]),
      };
    const payment =
      !remove && parsed.success && parsed.data.kind === "cash"
        ? await prepareWishlistPayment(form, true)
        : { payment: null, qr: null };
    if (payment.error) return { error: payment.error };
    const method = payment.payment ? randomUUID() : null;
    const photo = await prepareGiftPhoto();
    if ("error" in photo) return { error: photo.error };
    const { importedPhoto, manualPhoto } = photo;
    async function prepareGiftPhoto() {
      // Decode the optional preview before writing. A bad image never blocks a gift.
      let importedPhoto: Buffer | null = null;
      let manualPhoto = false;
      if (!remove && parsed.success && parsed.data.kind === "item") {
        const upload = form.get("image");
        manualPhoto = upload instanceof File && upload.size > 0;
        if (manualPhoto) {
          await limit("free-wishlist-upload", 20);
          const encoded = await encodeImage(upload, {
            position: "centre",
            fit: "inside",
            maxBytes: 524288,
          });
          if (encoded.error) return { error: encoded.error };
          importedPhoto = encoded.bytes;
        } else
          importedPhoto = await decodeImportedPhoto(form.get("imported_image"));
      }

      return { importedPhoto, manualPhoto };
    }
    const giftWrite = {
      credential: wishlist.credential,
      expected_revision: revision,
      gift: z.uuid().parse(gift),
      patch: parsed.success ? parsed.data : {},
    };
    const { error } = method
      ? await service().rpc("write_free_wishlist_cash_gift", {
          ...giftWrite,
          method,
          payment: payment.payment,
        })
      : await service().rpc("write_free_wishlist_item", {
          ...giftWrite,
          remove_item: remove,
        });
    if (error)
      return {
        error:
          error.message === "Gift limit reached"
            ? `Your wishlist has reached its ${wishlist.item_limit}-item limit. ${wishlist.account_linked ? "Remove a gift before adding another." : "Create a free account for up to 20 items, or remove a gift."}`
            : "We couldn’t save this gift. Reload your wishlist and check the gift details before trying again.",
      };
    const photoFailed = await saveGiftPhoto();
    async function saveGiftPhoto() {
      let photoFailed =
        !remove &&
        !manualPhoto &&
        Boolean(form.get("imported_image")) &&
        !importedPhoto;
      const imageBytes = payment.qr ?? importedPhoto;
      if (imageBytes) {
        try {
          const result = await storeWishlistImage(
            wishlist,
            revision + (method ? 2 : 1),
            gift,
            method,
            imageBytes,
          );
          photoFailed = Boolean(result.error);
        } catch {
          photoFailed = true;
        }
      }

      return photoFailed;
    }
    refreshWishlist(access, wishlist.slug);
    return {
      success: photoFailed
        ? method
          ? "Cash gift saved. We couldn’t confirm its QR was saved. Open Receiving details to check or upload it again."
          : "Gift saved. We couldn’t save its photo. Choose Edit gift to upload it again."
        : remove
          ? "Gift removed."
          : "Gift saved.",
      keepOpen: photoFailed,
      focus: photoFailed
        ? undefined
        : remove
          ? "wishlist-gift-editor"
          : `gift-${gift}`,
    };
  });
}
export async function uploadFreeGiftImage(
  access: WishlistAccess,
  revision: number,
  gift: string,
  method: string | null,
  _: Result,
  form: FormData,
) {
  return attempt(async () => {
    await limit("free-wishlist-upload", 20);
    const wishlist = await owner(access, revision);
    const item = wishlist.items.find((item) => item.id === gift);
    if (
      !item ||
      (method
        ? item.kind !== "cash" ||
          !item.payment_methods.some((p) => p.id === method)
        : item.kind !== "item")
    )
      throw new Error("Unavailable");
    if (method) await requirePaymentQrAccount();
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
    const result = await storeWishlistImage(
      wishlist,
      revision,
      gift,
      method,
      encoded.bytes,
    );
    if (result.error) return result;
    refreshWishlist(access, wishlist.slug);
    return {
      success: method
        ? "Payment QR saved. Check it in your payment app before sharing."
        : "Gift photo saved.",
    };
  });
}
export async function removeFreeGiftImage(
  access: WishlistAccess,
  revision: number,
  gift: string,
  method: string | null = null,
) {
  return attempt(async () => {
    await limit("free-wishlist-edit", 100);
    const wishlist = await owner(access, revision);
    const { error } = await service().rpc("finish_free_wishlist_image", {
      credential: wishlist.credential,
      expected_revision: revision,
      gift: z.uuid().parse(gift),
      media_id: null,
      payment_method: method === null ? null : z.uuid().parse(method),
    });
    if (error) return stale;
    refreshWishlist(access, wishlist.slug);
    return { success: method ? "Payment QR removed." : "Gift photo removed." };
  });
}
export async function savePaymentMethod(
  access: WishlistAccess,
  revision: number,
  gift: string,
  method: string,
  remove: boolean,
  _: Result,
  form: FormData,
) {
  return attempt(async () => {
    await limit("free-wishlist-payment-method", 60);
    const wishlist = await owner(access, revision);
    const prepared = remove
      ? { payment: null, qr: null }
      : await prepareWishlistPayment(form);
    if (prepared.error) return { error: prepared.error };
    const { error } = await service().rpc(
      "write_free_wishlist_payment_method",
      {
        credential: wishlist.credential,
        expected_revision: revision,
        gift: z.uuid().parse(gift),
        method: z.uuid().parse(method),
        patch: prepared.payment ?? {},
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
    let qrFailed = false;
    if (prepared.qr) {
      try {
        qrFailed = Boolean(
          (
            await storeWishlistImage(
              wishlist,
              revision + 1,
              gift,
              method,
              prepared.qr,
            )
          ).error,
        );
      } catch {
        qrFailed = true;
      }
    }
    refreshWishlist(access, wishlist.slug);
    return {
      success: remove
        ? "Payment method removed."
        : qrFailed
          ? "Payment details saved. We couldn’t confirm the QR was saved. Check before uploading again."
          : prepared.qr
            ? "Payment details and QR saved. Check the QR in your payment app before sharing."
            : "Payment details saved.",
      keepOpen: qrFailed,
    };
  });
}
export async function deleteFreeWishlist(
  access: WishlistAccess,
  _: Result,
  form: FormData,
) {
  const result = await attempt(async () => {
    if (field(form, "confirm") !== "DELETE")
      return { error: "Type DELETE to permanently delete this wishlist." };
    await limit("free-wishlist-delete", 20);
    const wishlist = await owner(access);
    const { error } = await service().rpc("delete_free_wishlist", {
      credential: wishlist.credential,
      expected_revision: wishlist.revision,
    });
    if (error) return stale;
    refreshWishlist(access, wishlist.slug);
    return {
      success: "Wishlist deleted. Its public link is no longer available.",
      link: "id" in access ? "/wishlists/mine" : "/wishlists/new",
    };
  });
  // Revalidation removes the editor and its form. Redirect on the server so
  // navigation does not depend on an effect in that now-unmounted form.
  if (result.link) redirect(result.link);
  return result;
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
      .max(textLimits.report)
      .safeParse(field(form, "reason"));
    if (!reason.success)
      return {
        error: `Enter a report between 1 and ${textLimits.report.toLocaleString("en-US")} characters.`,
      };
    const { error } = await service()
      .from("reports")
      .insert({ free_wishlist_id: wishlist.id, reason: reason.data });
    if (error) throw error;
    return { success: "Report submitted for review." };
  });
}

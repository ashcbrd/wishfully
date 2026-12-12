import { z } from "zod";
import { cashGiftCategoryIds } from "./gift-categories";
import { itemInput } from "./validation";
import { wishlistThemeIds } from "./wishlist-theme";
import {
  wishlistCoverIds,
  wishlistLayoutIds,
  type WishlistAppearanceSettings,
} from "./wishlist-appearance";
import { textLength, textLimits } from "./text-limits";

export const wishlistThemeInput = z.enum(wishlistThemeIds);
export const wishlistAppearanceInput = z.object({
  theme: wishlistThemeInput,
  cover: z.enum(wishlistCoverIds),
  layout: z.enum(wishlistLayoutIds),
  show_prices: z.boolean(),
  show_goals: z.boolean(),
});

export const anonymousGiftLimit = 10;
export const accountGiftLimit = 20;
export const wishlistGiftOrder = z
  .array(z.uuid())
  .min(1)
  .max(accountGiftLimit)
  .refine((ids) => new Set(ids).size === ids.length);
export const wishlistAccess = z.union([
  z
    .object({
      token: z.string().regex(/^[a-f0-9]{64}$/),
      editorId: z.uuid().optional(),
    })
    .strict(),
  z.object({ id: z.uuid() }).strict(),
]);
export type WishlistAccess = z.output<typeof wishlistAccess>;
export function wishlistEditorPath(access: WishlistAccess) {
  return "token" in access
    ? "/wishlists/edit/" + (access.editorId ?? access.token)
    : "/wishlists/mine/" + access.id;
}

export const freeWishlistInput = z.object({
  display_name: z.string().trim().max(textLimits.displayName).default(""),
  title: z.string().trim().min(1).max(textLimits.wishlistTitle),
  message: z.string().trim().max(textLimits.wishlistMessage).default(""),
});
export const freeGiftInput = itemInput
  .extend({
    kind: z.enum(["item", "cash"]).default("item"),
    category: z.enum(cashGiftCategoryIds).optional(),
    price: z.preprocess(
      (value) =>
        value == null || (typeof value === "string" && !value.trim())
          ? null
          : value,
      itemInput.shape.price.nullable(),
    ),
    url: itemInput.shape.url.refine(
      (url) =>
        textLength(url) <= textLimits.productLink &&
        (!url ||
          (URL.canParse(url) &&
            !new URL(url).username &&
            !new URL(url).password)),
      "Use a product link without login details, up to 2,000 characters",
    ),
  })
  .superRefine((gift, ctx) => {
    if (
      gift.kind === "cash" &&
      (gift.url || gift.variant || gift.quantity !== 1)
    )
      ctx.addIssue({
        code: "custom",
        message: "Cash gifts cannot have store links, variants or quantities.",
      });
  });
export const paymentMethodInput = z.object({
  provider: z.string().trim().min(1).max(textLimits.paymentProvider),
  recipient: z.string().trim().min(1).max(textLimits.paymentRecipient),
  account: z.string().trim().max(textLimits.paymentAccount).default(""),
  visibility: z.literal("on"),
});
export type PaymentMethod = Omit<
  z.output<typeof paymentMethodInput>,
  "visibility"
> & {
  id: string;
  image_id: string | null;
};
export type FreeGift = z.output<typeof freeGiftInput> & {
  id: string;
  image_id: string | null;
  payment_methods: PaymentMethod[];
};
type FreeWishlist = Omit<z.output<typeof freeWishlistInput>, "display_name"> & {
  display_name?: string;
} & WishlistAppearanceSettings & {
    id: string;
    slug: string;
    custom_slug?: string | null;
    revision: number;
    expires_at: string;
    items: FreeGift[];
  };
export type EditableWishlist = FreeWishlist & {
  source_slug?: string | null;
  published_at: string | null;
  account_linked: boolean;
  item_limit: number;
};
export type PublicGift = FreeGift;
export type PublicWishlist = FreeWishlist;

import { z } from "zod";
import { itemInput } from "./validation";

export const anonymousGiftLimit = 10;
export const accountGiftLimit = 20;
export const wishlistAccess = z.union([
  z.object({ token: z.string().regex(/^[a-f0-9]{64}$/) }).strict(),
  z.object({ id: z.uuid() }).strict(),
]);
export type WishlistAccess = z.output<typeof wishlistAccess>;
export function wishlistEditorPath(access: WishlistAccess) {
  return "token" in access
    ? "/wishlists/edit/" + access.token
    : "/wishlists/mine/" + access.id;
}

export const freeWishlistInput = z.object({
  title: z.string().trim().min(1).max(120),
  message: z.string().trim().max(1000).default(""),
});
export const freeGiftInput = itemInput
  .extend({
    kind: z.enum(["item", "cash"]).default("item"),
    url: itemInput.shape.url.refine(
      (url) =>
        url.length <= 2000 &&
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
  provider: z.string().trim().min(1).max(60),
  recipient: z.string().trim().min(1).max(100),
  account: z.string().trim().max(100).default(""),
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
export type FreeWishlist = z.output<typeof freeWishlistInput> & {
  id: string;
  slug: string;
  revision: number;
  expires_at: string;
  items: FreeGift[];
};
export type EditableWishlist = FreeWishlist & {
  account_linked: boolean;
  item_limit: number;
};

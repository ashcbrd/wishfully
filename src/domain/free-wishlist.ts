import { z } from "zod";
import { itemInput } from "./validation";

export const freeWishlistInput = z.object({
  title: z.string().trim().min(1).max(120),
  message: z.string().trim().max(1000).default(""),
});
export const freeGiftInput = itemInput.extend({
  url: itemInput.shape.url.refine(
    (url) =>
      url.length <= 2000 &&
      (!url ||
        (URL.canParse(url) &&
          !new URL(url).username &&
          !new URL(url).password)),
    "Use a product link without login details, up to 2,000 characters",
  ),
});
type FreeGift = z.output<typeof freeGiftInput> & {
  id: string;
  image_id: string | null;
};
export type FreeWishlist = z.output<typeof freeWishlistInput> & {
  id: string;
  slug: string;
  revision: number;
  expires_at: string;
  items: FreeGift[];
};

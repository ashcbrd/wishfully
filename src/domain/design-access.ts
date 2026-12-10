import { storyDesignIds } from "./story-designs";
export { storyDesignIds } from "./story-designs";
import { z } from "zod";
import { wishlistCoverIds } from "./wishlist-appearance";

const freeWishlistDesigns = ["gifts", "hearts", "minimal"] as const;
const freeStoryDesigns = ["poster", "edit", "soft-arch"] as const;
export const isFreeWishlistDesign = (design: string) =>
  freeWishlistDesigns.some((id) => id === design);
export const isFreeStoryDesign = (design: string) =>
  freeStoryDesigns.some((id) => id === design);

export const designIntent = z.discriminatedUnion("kind", [
  z
    .object({ kind: z.literal("appearance"), design: z.enum(wishlistCoverIds) })
    .strict(),
  z
    .object({ kind: z.literal("story"), design: z.enum(storyDesignIds) })
    .strict(),
]);
export type DesignIntent = z.infer<typeof designIntent>;

/** Only our public/account wishlist routes can be OAuth return destinations. */
export const designReturnPath = z
  .string()
  .max(180)
  .refine((value) => {
    const match =
      /^\/wishlists\/(?:[a-f0-9]{36}|mine\/[a-f0-9-]{36})\?(appearance|story)=([a-z-]+)$/.exec(
        value,
      );
    return Boolean(
      match &&
      designIntent.safeParse({
        kind: match[1] === "appearance" ? "appearance" : "story",
        design: match[2],
      }).success,
    );
  });

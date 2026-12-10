"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import type { Result } from "@/app/forms";
import { wishlistLinkInput } from "@/domain/wishlist-link";
import { wishlistAccount } from "@/server/free-wishlists";
import { attempt, field } from "@/server/result";
import { service, limit, consumeLimit } from "@/server/service";

export async function claimWishlistLink(
  id: string,
  revision: number,
  _: Result,
  form: FormData,
): Promise<Result> {
  return attempt(async () => {
    await limit("wishlist-link", 30, 3600);
    const user = await wishlistAccount();
    if (!user) return { error: "Sign in to choose a custom wishlist link." };
    await consumeLimit("wishlist-link-account:" + user.id, 20, 3600);
    if (
      !z.uuid().safeParse(id).success ||
      !z.number().int().positive().safeParse(revision).success
    )
      return { error: "Reload your wishlist and try again." };
    const parsed = wishlistLinkInput.safeParse(field(form, "custom_slug"));
    if (!parsed.success)
      return {
        error:
          "Use 3 to 30 letters, numbers or single hyphens, starting with a letter. Choose a name other than a Wishfully page name.",
      };
    const { data, error } = await service().rpc("claim_free_wishlist_link", {
      wid: id,
      account_owner: user.id,
      expected_revision: revision,
      link_slug: parsed.data,
    });
    if (error) throw error;
    if (data === "taken")
      return {
        error:
          "That link is already taken. Try your name with a birthday, occasion or a few numbers.",
      };
    if (data === "locked")
      return {
        error:
          "This wishlist already has a custom link. It stays fixed so shared links keep working.",
      };
    if (data !== "saved")
      return {
        error:
          "This change couldn’t be saved. Reload your wishlist and make sure you’re signed in to its account.",
      };
    revalidatePath("/wishlists/mine", "layout");
    revalidatePath("/" + parsed.data);
    return {
      success: "Custom link saved. It opens your wishlist once it’s published.",
    };
  });
}

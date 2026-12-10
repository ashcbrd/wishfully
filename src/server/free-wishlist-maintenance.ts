import { mediaStorage } from "@/server/media";
import "server-only";
import { service } from "./service";
export async function cleanupFreeWishlists() {
  const c = service();
  const { data: deleted, error } = await c.rpc("cleanup_free_wishlists");
  if (error) throw error;
  const { data: images, error: lookupError } = await c
    .from("free_wishlist_images")
    .select("id,path")
    .is("item_id", null)
    .limit(100);
  if (lookupError) throw lookupError;
  for (const image of images ?? []) {
    const { error: removeError } = await mediaStorage()
      .from("free-wishlist-media")
      .remove([image.path]);
    if (!removeError) {
      const { error: recordError } = await c
        .from("free_wishlist_images")
        .delete()
        .eq("id", image.id);
      if (recordError) throw recordError;
    }
  }
  return deleted as number;
}

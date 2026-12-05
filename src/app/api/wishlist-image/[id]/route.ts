import { z } from "zod";
import { service } from "@/server/service";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success)
    return new Response(null, { status: 404 });
  const c = service();
  // Only the current, ready photo of a live wishlist is visible, including between cleanup runs.
  const { data: item } = await c
    .from("free_wishlist_items")
    .select("id,wishlist_id")
    .eq("image_id", id)
    .maybeSingle();
  if (!item) return new Response(null, { status: 404 });
  const { data: wishlist } = await c.rpc("free_wishlist_view", {
    wid: item.wishlist_id,
  });
  if (!wishlist) return new Response(null, { status: 404 });
  const { data: media } = await c
    .from("free_wishlist_images")
    .select("path")
    .eq("id", id)
    .eq("item_id", item.id)
    .eq("ready", true)
    .maybeSingle();
  if (!media) return new Response(null, { status: 404 });
  const { data, error } = await c.storage
    .from("free-wishlist-media")
    .download(media.path);
  if (error || !data) return new Response(null, { status: 404 });
  return new Response(data, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

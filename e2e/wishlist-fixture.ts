import type { WishlistCover } from "../src/domain/wishlist-appearance";
import { createClient } from "@supabase/supabase-js";
import { randomBytes, randomUUID, createHash } from "node:crypto";

export async function wishlistFixture(
  giftNames = ["Mug", "Book", "Headphones"],
  cover: WishlistCover = "minimal",
) {
  if (
    process.env.TEST_DATABASE_IS_DISPOSABLE !== "1" ||
    process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:54321"
  )
    throw new Error("Disposable local backend required");
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
  const token = randomBytes(32).toString("hex"),
    slug = randomBytes(18).toString("hex"),
    credential = createHash("sha256").update(token).digest("hex");
  const rpc = async (name: string, args: Record<string, unknown>) => {
    const { data, error } = await admin.rpc(name, args);
    if (error) throw error;
    return data;
  };
  const id = await rpc("create_free_wishlist", {
    public_slug: slug,
    credential,
    list_title: "Reorder fixture",
    list_message: "",
  });
  if (cover !== "minimal") {
    const { error } = await admin
      .from("free_wishlists")
      .update({ cover })
      .eq("id", id);
    if (error) throw error;
  }
  const owner = () => rpc("read_owned_free_wishlist", { credential });
  for (const name of giftNames)
    await rpc("write_free_wishlist_item", {
      credential,
      expected_revision: (await owner()).revision,
      gift: randomUUID(),
      patch: {
        name,
        kind: "item",
        price: null,
        quantity: 1,
        variant: "",
        url: "",
        description: "",
        notes: "",
      },
      remove_item: false,
    });
  return {
    token,
    slug,
    credential,
    owner,
    rpc,
    cleanup: async () => {
      const { error } = await admin
        .from("free_wishlists")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
  };
}

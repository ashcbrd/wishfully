import { host } from "@/lib/supabase";
import { service } from "@/server/service";
export async function GET() {
  try {
    const { user } = await host();
    const c = service();
    const { data: events, error } = await c
      .from("events")
      .select("*")
      .eq("owner_id", user.id);
    if (error) throw error;
    const ids = events?.map((e) => e.id) ?? [];
    const { data: wishlists, error: wishlistError } = await c
      .from("free_wishlists")
      .select(
        "id,slug,title,message,theme,cover,layout,show_prices,show_goals,created_at,expires_at",
      )
      .eq("owner_id", user.id);
    if (wishlistError) throw wishlistError;
    const { data: wishlistLinks, error: linkError } = await c
      .from("free_wishlist_links")
      .select("slug,wishlist_id,created_at")
      .in(
        "wishlist_id",
        (wishlists ?? []).map((w) => w.id),
      );
    if (linkError) throw linkError;
    const { data: wishlistItems, error: itemError } = await c
      .from("free_wishlist_items")
      .select("*")
      .in(
        "wishlist_id",
        (wishlists ?? []).map((w) => w.id),
      );
    if (itemError) throw itemError;
    const { data: wishlistPaymentMethods, error: methodError } = await c
      .from("free_wishlist_payment_methods")
      .select("*")
      .in(
        "item_id",
        (wishlistItems ?? []).map((i) => i.id),
      );
    if (methodError) throw methodError;
    const [{ data: items }, { data: rsvps }, { data: payments }] =
      await Promise.all([
        c.from("items").select("*").in("event_id", ids),
        c
          .from("rsvps")
          .select("id,event_id,name,attending,members,answers,created_at")
          .in("event_id", ids),
        c
          .from("payments")
          .select("id,amount,currency,status,created_at,paid_at")
          .eq("owner_id", user.id),
      ]);
    return Response.json(
      {
        account: { id: user.id, email: user.email },
        events,
        items,
        rsvps,
        payments,
        wishlists,
        wishlistItems,
        wishlistLinks,
        wishlistPaymentMethods,
      },
      {
        headers: {
          "Content-Disposition": 'attachment; filename="account-data.json"',
          "Cache-Control": "private, no-store",
        },
      },
    );
  } catch {
    return new Response("Unauthorized", { status: 401 });
  }
}

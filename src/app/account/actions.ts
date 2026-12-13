"use server";
import { requireEvents } from "@/server/launch";
import { revalidatePath } from "next/cache";
import { host } from "@/lib/supabase";
import { attempt, field } from "@/server/result";
import type { Result } from "../forms";
export async function requestDeletion(_: Result, f: FormData) {
  return attempt(async () => {
    if (field(f, "confirmation") !== "DELETE MY ACCOUNT")
      return { error: "Type DELETE MY ACCOUNT." };
    const { client } = await host();
    const { error } = await client.rpc("request_account_delete");
    if (error) throw error;
    revalidatePath("/account");
    revalidatePath("/wishlists", "layout");
    return {
      success:
        "Account deletion requested. Saved wishlists and events are hidden; deletion runs after 30 days. You can cancel within that period. Wishlist expiry still applies.",
    };
  });
}
export async function cancelDeletion() {
  return attempt(async () => {
    const { client } = await host();
    const { error } = await client.rpc("cancel_account_delete");
    if (error) throw error;
    revalidatePath("/account");
    revalidatePath("/wishlists", "layout");
    return {
      success:
        "Account deletion canceled. Unexpired wishlists are available again. Restored events remain unpublished.",
    };
  });
}
export async function restoreEvent(id: string) {
  requireEvents();
  return attempt(async () => {
    const { client } = await host();
    const { error } = await client.rpc("restore_event", { eid: id });
    if (error) throw error;
    revalidatePath("/account");
    revalidatePath("/dashboard");
    return {
      success:
        "Event restored as unpublished. Its original expiration still applies.",
    };
  });
}

"use server";
import { mediaStorage } from "@/server/media";
import { requireEvents } from "@/server/launch";
import { encodeImage } from "@/server/images";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { host } from "@/lib/supabase";
import { service, limit } from "@/server/service";
import { attempt, field } from "@/server/result";
import type { Result } from "../forms";
export async function uploadMedia(eventId: string, _: Result, f: FormData) {
  requireEvents();
  return attempt(async () => {
    await limit("upload", 20);
    const { client } = await host();
    const { data: e } = await client
      .from("events")
      .select("id,expires_at")
      .eq("id", eventId)
      .single();
    if (!e || (e.expires_at && new Date(e.expires_at) <= new Date()))
      throw new Error("Unavailable");
    const encoded = await encodeImage(f.get("image"), {
      position: field(f, "position"),
    });
    if (encoded.error) return { error: encoded.error };
    const path = eventId + "/" + randomUUID() + ".webp";
    const c = service();
    const kind = field(f, "purpose") === "gallery" ? "gallery" : "cover";
    const gift = field(f, "gift");
    const { data: mid, error: reserveError } = gift
      ? await client.rpc("reserve_gift_media", { gift, media_path: path })
      : await client.rpc("reserve_media", {
          eid: eventId,
          media_path: path,
          kind,
        });
    if (reserveError || !mid)
      return { error: "Image limit reached or upload access unavailable." };
    const { error } = await mediaStorage()
      .from("event-media")
      .upload(path, encoded.bytes, {
        contentType: "image/webp",
        upsert: false,
      });
    if (error) {
      await c.from("media").delete().eq("id", mid);
      throw error;
    }
    const { error: finishError } = await client.rpc("finish_media", { mid });
    if (finishError) {
      await mediaStorage().from("event-media").remove([path]);
      await c.from("media").delete().eq("id", mid);
      throw finishError;
    }
    revalidatePath("/events/" + eventId);
    return { success: "Image processed and saved." };
  });
}

export async function removeMedia(id: string) {
  requireEvents();
  return attempt(async () => {
    const { client } = await host();
    const { error } = await client.rpc("remove_media", { mid: id });
    if (error) throw error;
    revalidatePath("/events");
    return { success: "Image removed." };
  });
}

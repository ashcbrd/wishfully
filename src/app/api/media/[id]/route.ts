import { mediaStorage } from "@/server/media";
import { db } from "@/lib/supabase";
import { service } from "@/server/service";
import { digest } from "@/server/credentials";
import { z } from "zod";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success)
    return new Response(null, { status: 404 });
  const url = new URL(request.url);
  const invite = url.searchParams.get("invite") ?? "";
  const mid = url.searchParams.get("media");
  const hostClient = await db();
  const { data: owned } = await hostClient
    .from("events")
    .select("id")
    .eq("id", id)
    .maybeSingle();
  const c = service();
  if (!owned) {
    const { data: allowed } = await c.rpc("guest_access", {
      eid: id,
      invite_digest: invite ? digest(invite) : "",
    });
    if (!allowed) return new Response(null, { status: 404 });
  }
  const { data: e } = await c
    .from("events")
    .select("cover_path,premium_until")
    .eq("id", id)
    .single();
  let path = e?.cover_path;
  if (mid) {
    if (!z.uuid().safeParse(mid).success)
      return new Response(null, { status: 404 });
    const { data: m } = await c
      .from("media")
      .select("path,purpose")
      .eq("id", mid)
      .eq("event_id", id)
      .eq("ready", true)
      .single();
    if (
      m?.purpose === "gallery" &&
      !owned &&
      (!e?.premium_until || new Date(e.premium_until) <= new Date())
    )
      return new Response(null, { status: 404 });
    path = m?.path;
  }
  if (!path) return new Response(null, { status: 404 });
  const { data, error } = await mediaStorage()
    .from("event-media")
    .download(path);
  if (error || !data) return new Response(null, { status: 404 });
  return new Response(data, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

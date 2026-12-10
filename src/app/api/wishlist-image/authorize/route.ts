import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { mediaConfiguration } from "@/server/media-store";
import { service } from "@/server/service";
const headers = { "Cache-Control": "private, no-store" };

/** Cloudflare receives only a current public object's path, never database credentials. */
export async function POST(request: Request) {
  try {
    const config = mediaConfiguration(process.env);
    if (config.provider !== "r2")
      return new Response(null, { status: 404, headers });
    const actual = Buffer.from(request.headers.get("authorization") ?? "");
    const expected = Buffer.from("Bearer " + config.authorizationSecret);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
      return new Response(null, { status: 404, headers });
    if (request.headers.get("content-type") !== "application/json")
      return new Response(null, { status: 400, headers });
    const reader = request.body?.getReader();
    if (!reader) return new Response(null, { status: 400, headers });
    const chunks: Uint8Array[] = [];
    let size = 0;
    try {
      for (;;) {
        const next = await reader.read();
        if (next.done) break;
        size += next.value.length;
        if (size > 128) {
          await reader.cancel();
          return new Response(null, { status: 413, headers });
        }
        chunks.push(next.value);
      }
    } finally {
      reader.releaseLock();
    }
    const parsed = z
      .object({ id: z.uuid() })
      .strict()
      .safeParse(JSON.parse(Buffer.concat(chunks).toString("utf8")));
    if (!parsed.success) return new Response(null, { status: 400, headers });
    const { data, error } = await service().rpc("read_free_wishlist_image", {
      media_id: parsed.data.id,
    });
    if (error) return new Response(null, { status: 503, headers });
    if (!data || typeof data.path !== "string")
      return new Response(null, { status: 404, headers });
    return Response.json({ path: data.path }, { headers });
  } catch {
    return new Response(null, { status: 400, headers });
  }
}

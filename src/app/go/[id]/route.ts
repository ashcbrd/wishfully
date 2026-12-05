import { service } from "@/server/service";
import { digest } from "@/server/credentials";
import { affiliateTarget } from "@/domain/affiliate";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const invite = new URL(request.url).searchParams.get("invite") ?? "";
  const c = service();
  const { data: i } = await c
    .from("items")
    .select("event_id,url,hidden")
    .eq("id", id)
    .single();
  if (!i || !i.url || i.hidden)
    return new Response("Unavailable", { status: 404 });
  const { data: allowed } = await c.rpc("guest_access", {
    eid: i.event_id,
    invite_digest: invite ? digest(invite) : "",
  });
  if (!allowed) return new Response("Unavailable", { status: 404 });
  try {
    const target = affiliateTarget(
      i.url,
      process.env.ENABLE_AFFILIATES === "true"
        ? JSON.parse(process.env.AFFILIATE_RULES_JSON ?? "[]")
        : [],
    );
    return new Response(null, {
      status: 302,
      headers: {
        Location: target.url,
        "Referrer-Policy": "no-referrer",
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    try {
      const original = affiliateTarget(i.url, []);
      return new Response(null, {
        status: 302,
        headers: {
          Location: original.url,
          "Referrer-Policy": "no-referrer",
          "Cache-Control": "private, no-store",
        },
      });
    } catch {
      return new Response("Retailer link unavailable", { status: 503 });
    }
  }
}

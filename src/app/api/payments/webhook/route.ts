import { z } from "zod";
import { service, limit } from "@/server/service";
import { paymentsEnabled, reconcilePayment } from "@/server/payments";
export async function POST(request: Request) {
  if (!paymentsEnabled()) return new Response(null, { status: 503 });
  try {
    await limit("payment-webhook", 120, 60);
    if (Number(request.headers.get("content-length") ?? 0) > 16384)
      return new Response(null, { status: 413 });
    const text = await request.text();
    if (text.length > 16384) return new Response(null, { status: 413 });
    const body = z.object({ id: z.string().uuid() }).parse(JSON.parse(text));
    const { data: p } = await service()
      .from("payments")
      .select("id")
      .eq("provider_id", body.id)
      .maybeSingle();
    if (p) await reconcilePayment(p.id);
    return new Response(null, { status: 202 });
  } catch {
    return new Response(null, { status: 503 });
  }
}

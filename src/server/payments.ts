import "server-only";
import { eventsEnabled } from "@/domain/launch";
import { z } from "zod";
import { service } from "./service";
import { required, origin } from "./config";
import { verifiedSettlement, providerPayment } from "@/domain/payment";
export function paymentsEnabled() {
  return (
    eventsEnabled &&
    process.env.ENABLE_PREMIUM_CHECKOUT === "true" &&
    Boolean(process.env.MAYA_PUBLIC_KEY && process.env.MAYA_SECRET_KEY)
  );
}
function base() {
  return process.env.MAYA_ENVIRONMENT === "production"
    ? "https://pg.paymaya.com"
    : "https://pg-sandbox.paymaya.com";
}
class MayaResponseError extends Error {
  constructor(readonly status: number) {
    super("Payment provider rejected the request");
  }
}
async function maya(path: string, key: string, body?: unknown) {
  const response = await fetch(base() + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization:
        "Basic " + Buffer.from(required(key) + ":").toString("base64"),
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new MayaResponseError(response.status);
  return response.json();
}
const checkout = z.object({
  checkoutId: z.string().uuid(),
  redirectUrl: z.url(),
});
export async function createCheckout(eventId: string, ownerId: string) {
  if (!paymentsEnabled()) throw new Error("Payments unavailable");
  const c = service();
  const { data: payment, error } = await c
    .rpc("begin_checkout", { eid: eventId, buyer: ownerId, price: 29900 })
    .single();
  if (error || !payment)
    throw new Error("Payment already pending; reconcile before retrying");
  const p = z
    .object({ id: z.uuid(), amount: z.number().int().positive() })
    .parse(payment);
  const resultUrl = origin() + "/payments/result";
  let data: z.infer<typeof checkout>;
  try {
    data = checkout.parse(
      await maya("/checkout/v1/checkouts", "MAYA_PUBLIC_KEY", {
        totalAmount: { value: p.amount / 100, currency: "PHP" },
        requestReferenceNumber: p.id,
        redirectUrl: {
          success: resultUrl,
          failure: resultUrl,
          cancel: resultUrl,
        },
      }),
    );
  } catch (error) {
    if (
      error instanceof MayaResponseError &&
      [400, 401, 403, 404, 422].includes(error.status)
    ) {
      const { error: saveError } = await c
        .from("payments")
        .update({ status: "failed", verified_at: new Date().toISOString() })
        .eq("id", p.id);
      if (saveError) throw saveError;
    }
    throw error;
  }
  const url = new URL(data.redirectUrl);
  if (
    url.protocol !== "https:" ||
    ![
      "payments.maya.ph",
      "payments-web.maya.ph",
      "payments-web-sandbox.paymaya.com",
      "payments-web.paymaya.com",
      "payments.paymaya.com",
    ].includes(url.hostname)
  )
    throw new Error("Unexpected checkout origin");
  const { error: saveError } = await c
    .from("payments")
    .update({
      provider_id: data.checkoutId,
      redirect_url: data.redirectUrl,
      status: "pending",
    })
    .eq("id", p.id);
  if (saveError) throw saveError;
  return data.redirectUrl;
}
export async function reconcilePayment(id: string) {
  const c = service();
  const { data: p, error } = await c
    .from("payments")
    .select("id,provider_id,amount,status,created_at")
    .eq("id", id)
    .single();
  if (error || !p) throw new Error("Unavailable");
  let raw: unknown;
  if (p.provider_id)
    raw = await maya(
      "/payments/v1/payments/" + encodeURIComponent(p.provider_id),
      "MAYA_SECRET_KEY",
    );
  else {
    const found: unknown = await maya(
      "/payments/v1/payment-rrns/" + encodeURIComponent(p.id),
      "MAYA_SECRET_KEY",
    );
    const entries = Array.isArray(found) ? found : [found];
    if (entries.length !== 1)
      throw new Error("Ambiguous payment requires review");
    const candidate = providerPayment.parse(entries[0]);
    if (candidate.requestReferenceNumber !== p.id) throw new Error("Mismatch");
    raw = candidate;
    const { error: saveError } = await c
      .from("payments")
      .update({ provider_id: candidate.id })
      .eq("id", p.id)
      .is("provider_id", null);
    if (saveError) throw saveError;
    p.provider_id = candidate.id;
  }
  const result = verifiedSettlement(raw, {
    id: p.provider_id,
    reference: p.id,
    amount: p.amount,
  });
  if (result.status === "PAYMENT_SUCCESS") {
    const { error: confirmError } = await c.rpc("confirm_payment", {
      pid: p.id,
      provider: p.provider_id,
      paid: result.paidAt,
      expected_amount: p.amount,
    });
    if (confirmError) throw confirmError;
  } else if (
    ["PAYMENT_FAILED", "PAYMENT_EXPIRED", "PAYMENT_CANCELLED"].includes(
      result.status,
    ) &&
    p.status !== "paid"
  ) {
    const { error: saveError } = await c
      .from("payments")
      .update({ status: "failed", verified_at: new Date().toISOString() })
      .eq("id", p.id);
    if (saveError) throw saveError;
  } else if (/REFUND|VOID|CHARGEBACK/.test(result.status)) {
    const { error: revokeError } = await c.rpc("reverse_payment", {
      pid: p.id,
    });
    if (revokeError) throw revokeError;
  } else {
    const { error: saveError } = await c
      .from("payments")
      .update({ verified_at: new Date().toISOString() })
      .eq("id", p.id);
    if (saveError) throw saveError;
  }
  return result.status;
}
export async function reconcilePending() {
  if (!paymentsEnabled()) return 0;
  const { data, error } = await service()
    .from("payments")
    .select("id")
    .in("status", ["creating", "pending", "paid"])
    .order("verified_at", { nullsFirst: true })
    .limit(25);
  if (error) throw error;
  let count = 0;
  for (const p of data ?? []) {
    try {
      await reconcilePayment(p.id);
      count++;
    } catch {
      console.warn(
        JSON.stringify({ event: "payment_reconcile_failed", id: p.id }),
      );
    }
  }
  return count;
}

import { z } from "zod";
export const providerPayment = z
  .object({
    id: z.string(),
    requestReferenceNumber: z.string(),
    paymentStatus: z.string(),
    totalAmount: z.object({
      value: z.union([z.number(), z.string()]),
      currency: z.string(),
    }),
    paymentDetails: z
      .object({ paymentAt: z.string().datetime({ offset: true }).optional() })
      .passthrough()
      .optional(),
    createdAt: z.string().datetime({ offset: true }),
    updatedAt: z.string().datetime({ offset: true }).optional(),
  })
  .passthrough();
export function verifiedSettlement(
  raw: unknown,
  expected: { id: string; reference: string; amount: number },
) {
  const p = providerPayment.parse(raw);
  if (
    p.id !== expected.id ||
    p.requestReferenceNumber !== expected.reference ||
    p.totalAmount.currency !== "PHP" ||
    !/^\d+(\.\d{1,2})?$/.test(String(p.totalAmount.value)) ||
    Math.round(Number(p.totalAmount.value) * 100) !== expected.amount
  )
    throw new Error("Payment mismatch");
  const settlementTime = p.paymentDetails?.paymentAt ?? p.updatedAt;
  if (p.paymentStatus === "PAYMENT_SUCCESS" && !settlementTime)
    throw new Error("Missing settlement timestamp");
  const paidAt = new Date(settlementTime ?? p.createdAt);
  if (
    !Number.isFinite(paidAt.getTime()) ||
    paidAt.getTime() < new Date(p.createdAt).getTime() ||
    paidAt.getTime() > Date.now() + 300000
  )
    throw new Error("Invalid payment date");
  return { status: p.paymentStatus, paidAt: paidAt.toISOString() };
}

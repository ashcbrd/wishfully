import { z } from "zod";
const price = z.coerce
  .number()
  .finite()
  .min(0)
  .max(10000000)
  .transform((v) => Math.round(v * 100));
export const eventInput = z
  .object({
    title: z.string().trim().min(1).max(120),
    starts_at: z.string().datetime({ offset: true }),
    location: z.string().trim().min(1).max(500),
    message: z.string().trim().max(2000),
    motif: z.string().trim().max(200),
    minimum: price,
    maximum: price,
    has_wishlist: z.boolean(),
  })
  .refine(
    (v) => v.minimum <= v.maximum,
    "Minimum price must not exceed maximum",
  );
export const itemInput = z.object({
  name: z.string().trim().min(1).max(150),
  price: price,
  quantity: z.coerce.number().int().min(1).max(100),
  variant: z.string().trim().max(200),
  description: z.string().trim().max(1000).default(""),
  notes: z.string().trim().max(500).default(""),
  url: z.union([
    z.literal(""),
    z
      .url()
      .refine(
        (v) => URL.canParse(v) && new URL(v).protocol === "https:",
        "Use an HTTPS product link",
      ),
  ]),
});
export function freeExpiry(published: Date): Date {
  return new Date(published.getTime() + 30 * 86400000);
}
export function pesos(minor: number): string {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(minor / 100);
}

export const appearanceInput = z.object({
  template: z.enum(["classic-v1", "minimal-v1", "celebration-v1"]),
  accent: z.string().regex(/^#[a-fA-F0-9]{6}$/),
  font_preset: z.enum(["system", "serif", "rounded"]),
  host_contact: z.string().trim().max(300).default(""),
  children_welcome: z.boolean(),
});

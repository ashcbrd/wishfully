import "server-only";
import sharp from "sharp";

/** Decode, bound dimensions, strip metadata and re-encode every upload. Never trust MIME or filename. */
export async function encodeImage(
  file: unknown,
  options: {
    position: string;
    fit?: "cover" | "inside";
    maxBytes?: number;
    paymentQr?: boolean;
  },
) {
  if (!(file instanceof File) || file.size < 1 || file.size > 5 * 1024 * 1024)
    return { error: "Choose an image up to 5 MB." } as const;
  if (!["centre", "north", "south", "east", "west"].includes(options.position))
    return { error: "Choose a valid crop position." } as const;
  const image = sharp(Buffer.from(await file.arrayBuffer()), {
    limitInputPixels: 20000000,
  });
  const meta = await image.metadata();
  if (!["jpeg", "png", "webp"].includes(meta.format ?? ""))
    return { error: "Only JPEG, PNG and WebP images are supported." } as const;
  const oriented = image.rotate();
  // Preserve QR modules and the surrounding quiet zone. Never crop, rescale or
  // apply lossy photo compression to payment codes.
  const output = options.paymentQr
    ? oriented
    : oriented.resize(1600, 1000, {
        fit: options.fit ?? "cover",
        position: options.position,
      });
  const bytes = await output
    .webp(options.paymentQr ? { lossless: true } : { quality: 82 })
    .toBuffer();
  if (options.maxBytes && bytes.length > options.maxBytes)
    return {
      error: options.paymentQr
        ? "This QR image is too large. Use the original QR image from your payment app, keeping the full code and its white border."
        : "This photo is too detailed. Choose a smaller or simpler image.",
    } as const;
  return { bytes } as const;
}

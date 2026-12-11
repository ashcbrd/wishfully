import "server-only";
import sharp from "sharp";
import { workCapacity } from "./work-capacity";
const imageCapacity = workCapacity(2);
import {
  IMAGE_MAX_PIXELS,
  IMAGE_UPLOAD_MAX_BYTES,
  PHOTO_MAX_WIDTH,
  PHOTO_MAX_HEIGHT,
} from "@/domain/image-policy";

/** Decode, bound dimensions, strip metadata and re-encode every upload. Never trust MIME or filename. */
async function encodeImageBytes(
  file: unknown,
  options: {
    position: string;
    fit?: "cover" | "inside";
    maxBytes?: number;
    paymentQr?: boolean;
  },
) {
  if (
    !(file instanceof File) ||
    file.size < 1 ||
    file.size > IMAGE_UPLOAD_MAX_BYTES
  )
    return { error: "Choose an image up to 5 MB." } as const;
  if (!["centre", "north", "south", "east", "west"].includes(options.position))
    return { error: "Choose a valid crop position." } as const;
  const image = sharp(Buffer.from(await file.arrayBuffer()), {
    limitInputPixels: IMAGE_MAX_PIXELS,
  });
  const meta = await image.metadata();
  if (!["jpeg", "png", "webp"].includes(meta.format ?? ""))
    return { error: "Only JPEG, PNG and WebP images are supported." } as const;
  const oriented = image.rotate();
  // Preserve QR modules and the surrounding quiet zone. Never crop, rescale or
  // apply lossy photo compression to payment codes.
  let bytes: Buffer = Buffer.alloc(0);
  for (const scale of options.paymentQr ? [1] : [1, 0.85, 0.7, 0.55]) {
    const output = options.paymentQr
      ? oriented.clone()
      : oriented
          .clone()
          .resize(
            Math.round(PHOTO_MAX_WIDTH * scale),
            Math.round(PHOTO_MAX_HEIGHT * scale),
            {
              fit: options.fit ?? "cover",
              position: options.position,
              withoutEnlargement: true,
            },
          );
    bytes = await output
      .webp(
        options.paymentQr
          ? { lossless: true }
          : { quality: scale === 1 ? 82 : 76 },
      )
      .toBuffer();
    if (!options.maxBytes || bytes.length <= options.maxBytes) break;
  }
  if (options.maxBytes && bytes.length > options.maxBytes)
    return {
      error: options.paymentQr
        ? "This QR image is too large. Use the original QR image from your payment app, keeping the full code and its white border."
        : "This photo is too detailed. Choose a smaller or simpler image.",
    } as const;
  return { bytes } as const;
}

export async function encodeImage(
  ...args: Parameters<typeof encodeImageBytes>
) {
  return imageCapacity(() => encodeImageBytes(...args));
}

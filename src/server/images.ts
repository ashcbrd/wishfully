import "server-only";
import sharp from "sharp";

/** Decode, bound dimensions, strip metadata and re-encode every upload. Never trust MIME or filename. */
export async function encodeImage(
  file: unknown,
  options: { position: string; fit?: "cover" | "inside"; maxBytes?: number },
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
  const bytes = await image
    .rotate()
    .resize(1600, 1000, {
      fit: options.fit ?? "cover",
      position: options.position,
    })
    .webp({ quality: 82 })
    .toBuffer();
  if (options.maxBytes && bytes.length > options.maxBytes)
    return {
      error: "This photo is too detailed. Choose a smaller or simpler image.",
    } as const;
  return { bytes } as const;
}

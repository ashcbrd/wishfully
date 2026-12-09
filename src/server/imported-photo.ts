import "server-only";
import { encodeImage } from "./images";
import { PHOTO_UPLOAD_TARGET_BYTES } from "@/domain/image-policy";

/** A preview posted back by a browser is untrusted, even if we generated it. */
export async function decodeImportedPhoto(
  value: unknown,
): Promise<Buffer | null> {
  if (typeof value !== "string" || !value || value.length > 650_000)
    return null;
  const prefix = "data:image/webp;base64,";
  if (!value.startsWith(prefix)) return null;
  const base64 = value.slice(prefix.length);
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64) || base64.length % 4) return null;
  const bytes = Buffer.from(base64, "base64");
  if (!bytes.length || bytes.length > PHOTO_UPLOAD_TARGET_BYTES) return null;
  try {
    const encoded = await encodeImage(
      new File([new Uint8Array(bytes)], "import.webp"),
      { position: "centre", fit: "inside", maxBytes: 524288 },
    );
    return encoded.bytes ?? null;
  } catch {
    return null;
  }
}

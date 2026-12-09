import {
  IMAGE_MAX_PIXELS,
  PHOTO_SOURCE_MAX_BYTES,
  PHOTO_UPLOAD_TARGET_BYTES,
  fitPhoto,
} from "@/domain/image-policy";

export class PhotoPreparationError extends Error {}

async function validatePhoto(file: File) {
  if (!file.size || file.size > PHOTO_SOURCE_MAX_BYTES)
    throw new PhotoPreparationError("Choose a photo up to 20 MB.");
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const jpeg = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every(
    (byte, index) => header[index] === byte,
  );
  const text = new TextDecoder().decode(header);
  const webp = text.startsWith("RIFF") && text.slice(8) === "WEBP";
  if (!jpeg && !png && !webp)
    throw new PhotoPreparationError("Choose a JPEG, PNG or WebP photo.");
}

function encode(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob?.size) resolve(blob);
        else reject(new Error("Image encoding failed"));
      },
      "image/webp",
      quality,
    );
  });
}

/** Runs entirely on the device. Payment QRs must never enter this photo path. */
export async function preparePhoto(file: File, signal: AbortSignal) {
  let bitmap: ImageBitmap | undefined;
  let canvas: HTMLCanvasElement | undefined;
  try {
    signal.throwIfAborted();
    await validatePhoto(file);
    signal.throwIfAborted();
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    signal.throwIfAborted();
    if (
      !bitmap.width ||
      !bitmap.height ||
      bitmap.width * bitmap.height > IMAGE_MAX_PIXELS
    )
      throw new PhotoPreparationError(
        "Choose a photo up to 20 megapixels. Export a smaller copy and try again.",
      );
    canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable");
    // Browsers without WebP encoding return PNG, preserving transparency.
    // Bounded resizing also keeps that fallback within the upload budget.
    for (const scale of [1, 0.85, 0.7, 0.55]) {
      signal.throwIfAborted();
      const size = fitPhoto(bitmap.width, bitmap.height, scale);
      canvas.width = size.width;
      canvas.height = size.height;
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      context.drawImage(bitmap, 0, 0, size.width, size.height);
      const blob = await encode(canvas, scale === 1 ? 0.82 : 0.76);
      signal.throwIfAborted();
      if (file.size <= PHOTO_UPLOAD_TARGET_BYTES && file.size <= blob.size)
        return file;
      if (blob.size <= PHOTO_UPLOAD_TARGET_BYTES) {
        const extension = blob.type === "image/webp" ? "webp" : "png";
        return new File(
          [blob],
          file.name.replace(/\.[^.]*$/, "") + "." + extension,
          {
            type: blob.type,
            lastModified: file.lastModified,
          },
        );
      }
    }
    throw new PhotoPreparationError(
      "This photo is too detailed to prepare. Choose a smaller copy and try again.",
    );
  } catch (error) {
    if (signal.aborted || error instanceof PhotoPreparationError) throw error;
    throw new PhotoPreparationError(
      "We couldn’t prepare this photo. Try another JPEG, PNG or WebP image.",
    );
  } finally {
    bitmap?.close();
    if (canvas) canvas.width = canvas.height = 0;
  }
}

export function photoSize(bytes: number) {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.ceil(bytes / 1024))} KB`;
}

export const IMAGE_UPLOAD_MAX_BYTES = 5 * 1024 * 1024;
export const IMAGE_MAX_PIXELS = 20_000_000;
export const PHOTO_SOURCE_MAX_BYTES = 20 * 1024 * 1024;
export const PHOTO_UPLOAD_TARGET_BYTES = 450 * 1024;
export const PHOTO_MAX_WIDTH = 1600;
export const PHOTO_MAX_HEIGHT = 1000;

/** Preserve the entire image and never enlarge a small source. */
export function fitPhoto(width: number, height: number, scale = 1) {
  const ratio = Math.min(
    1,
    (PHOTO_MAX_WIDTH * scale) / width,
    (PHOTO_MAX_HEIGHT * scale) / height,
  );
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

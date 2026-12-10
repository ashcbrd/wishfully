export type SquareCrop = { x: number; y: number; size: number };
export type CropPosition = { x: number; y: number; zoom: number };
export const centeredCrop: CropPosition = { x: 0.5, y: 0.5, zoom: 1 };
export const clampCrop = (value: number) => Math.max(0, Math.min(1, value));

export function squareCrop(
  width: number,
  height: number,
  position: CropPosition,
): SquareCrop {
  const size =
    Math.min(width, height) / Math.max(1, Math.min(3, position.zoom));
  return {
    x: (width - size) * clampCrop(position.x),
    y: (height - size) * clampCrop(position.y),
    size,
  };
}

export function validCrop(crop: SquareCrop, width: number, height: number) {
  return (
    [crop.x, crop.y, crop.size].every(Number.isFinite) &&
    crop.x >= 0 &&
    crop.y >= 0 &&
    crop.size >= 1 &&
    crop.x + crop.size <= width + 0.001 &&
    crop.y + crop.size <= height + 0.001
  );
}

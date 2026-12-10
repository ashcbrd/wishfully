import { expect, it } from "vitest";
import { squareCrop, centeredCrop, validCrop } from "../src/domain/photo-crop";
it("centers portrait and landscape crops without stretching", () => {
  expect(squareCrop(1200, 800, centeredCrop)).toEqual({
    x: 200,
    y: 0,
    size: 800,
  });
  expect(squareCrop(800, 1200, centeredCrop)).toEqual({
    x: 0,
    y: 200,
    size: 800,
  });
});
it("keeps drag and zoom inside the source at every corner", () => {
  for (const [width, height] of [
    [1200, 800],
    [800, 1200],
    [800, 800],
  ]) {
    for (const x of [-1, 0, 0.5, 1, 2])
      for (const y of [-1, 0, 0.5, 1, 2])
        for (const zoom of [0, 1, 2, 3, 4]) {
          const crop = squareCrop(width, height, { x, y, zoom });
          expect(validCrop(crop, width, height)).toBe(true);
          expect(crop.size).toBeGreaterThanOrEqual(Math.min(width, height) / 3);
        }
  }
});

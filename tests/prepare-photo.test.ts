import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  fitPhoto,
  PHOTO_UPLOAD_TARGET_BYTES,
} from "../src/domain/image-policy";
import { preparePhoto } from "../src/components/controls/prepare-photo";

const pngHeader = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
const photo = (bytes = 900_000) =>
  new File([pngHeader, new Uint8Array(bytes)], "gift.png", {
    type: "image/png",
  });
let bitmap: { width: number; height: number; close: ReturnType<typeof vi.fn> };
let canvas: {
  width: number;
  height: number;
  getContext: ReturnType<typeof vi.fn>;
  toBlob: ReturnType<typeof vi.fn>;
};

beforeEach(() => {
  bitmap = { width: 4000, height: 3000, close: vi.fn() };
  canvas = {
    width: 0,
    height: 0,
    getContext: vi.fn(() => ({ drawImage: vi.fn() })),
    toBlob: vi.fn((callback: (blob: Blob | null) => void) =>
      callback(new Blob([new Uint8Array(120_000)], { type: "image/webp" })),
    ),
  };
  vi.stubGlobal(
    "createImageBitmap",
    vi.fn(async () => bitmap),
  );
  vi.stubGlobal("document", { createElement: vi.fn(() => canvas) });
});
afterEach(() => vi.unstubAllGlobals());

it("fits portrait and landscape photos without cropping or enlargement", () => {
  expect(fitPhoto(4000, 3000)).toEqual({ width: 1333, height: 1000 });
  expect(fitPhoto(3000, 4000)).toEqual({ width: 750, height: 1000 });
  expect(fitPhoto(40, 20)).toEqual({ width: 40, height: 20 });
});

it("returns a smaller upload file and releases decoded image memory", async () => {
  const original = photo();
  const result = await preparePhoto(original, new AbortController().signal);
  expect(result.type).toBe("image/webp");
  expect(result.name).toBe("gift.webp");
  expect(result.size).toBeLessThan(original.size);
  expect(result.size).toBeLessThanOrEqual(PHOTO_UPLOAD_TARGET_BYTES);
  expect(original.size).toBe(900_008);
  expect(bitmap.close).toHaveBeenCalledOnce();
  expect(canvas.width).toBe(0);
  expect(canvas.height).toBe(0);
});

it("keeps an already smaller source instead of increasing the upload", async () => {
  const original = photo(100);
  expect(await preparePhoto(original, new AbortController().signal)).toBe(
    original,
  );
});

it("rejects oversized files, empty files and disguised SVG before decoding", async () => {
  for (const file of [
    photo(20 * 1024 * 1024),
    new File([], "empty.png"),
    new File(["<svg></svg>"], "gift.png", { type: "image/png" }),
  ]) {
    await expect(
      preparePhoto(file, new AbortController().signal),
    ).rejects.toThrow();
  }
  expect(createImageBitmap).not.toHaveBeenCalled();
});

it("rejects excessive decoded dimensions and releases the bitmap", async () => {
  bitmap.width = bitmap.height = 5000;
  await expect(
    preparePhoto(photo(), new AbortController().signal),
  ).rejects.toThrow("megapixels");
  expect(bitmap.close).toHaveBeenCalledOnce();
  expect(canvas.toBlob).not.toHaveBeenCalled();
});

it("does not publish a result after selection cancellation", async () => {
  const controller = new AbortController();
  canvas.toBlob.mockImplementation((callback: (blob: Blob) => void) => {
    controller.abort();
    callback(new Blob(["cancelled"], { type: "image/webp" }));
  });
  await expect(preparePhoto(photo(), controller.signal)).rejects.toThrow();
  expect(bitmap.close).toHaveBeenCalledOnce();
  expect(canvas.width).toBe(0);
});

it("supports a smaller PNG fallback when WebP encoding is unavailable", async () => {
  canvas.toBlob.mockImplementation((callback: (blob: Blob) => void) =>
    callback(new Blob([pngHeader], { type: "image/png" })),
  );
  const result = await preparePhoto(photo(), new AbortController().signal);
  expect(result.type).toBe("image/png");
  expect(result.name).toBe("gift.png");
});

it("fails safely when encoding fails or cannot meet the size budget", async () => {
  canvas.toBlob.mockImplementation((callback: (blob: Blob | null) => void) =>
    callback(null),
  );
  await expect(
    preparePhoto(photo(), new AbortController().signal),
  ).rejects.toThrow("prepare");
  canvas.toBlob.mockImplementation((callback: (blob: Blob) => void) =>
    callback(new Blob([new Uint8Array(800_000)], { type: "image/png" })),
  );
  await expect(
    preparePhoto(photo(), new AbortController().signal),
  ).rejects.toThrow("too detailed");
  expect(bitmap.close).toHaveBeenCalledTimes(2);
});

it("saves the chosen square pixels even when the original file is smaller", async () => {
  const drawImage = vi.fn();
  canvas.getContext.mockReturnValue({ drawImage });
  const original = photo(100);
  const crop = { x: 1000, y: 500, size: 2000 };
  const result = await preparePhoto(
    original,
    new AbortController().signal,
    crop,
  );
  expect(result).not.toBe(original);
  expect(drawImage).toHaveBeenCalledWith(
    bitmap,
    1000,
    500,
    2000,
    2000,
    0,
    0,
    1000,
    1000,
  );
  expect(bitmap.close).toHaveBeenCalledOnce();
});

it("rejects invalid crops instead of silently clipping outside the photo", async () => {
  for (const crop of [
    { x: -1, y: 0, size: 20 },
    { x: 0, y: 0, size: 4000 },
    { x: NaN, y: 0, size: 100 },
    { x: 0, y: 0, size: 0 },
  ]) {
    await expect(
      preparePhoto(photo(), new AbortController().signal, crop),
    ).rejects.toThrow("inside the photo");
  }
  expect(canvas.toBlob).not.toHaveBeenCalled();
  expect(bitmap.close).toHaveBeenCalledTimes(4);
});

import { it, expect, vi } from "vitest";
import sharp from "sharp";
vi.mock("server-only", () => ({}));
import { encodeImage } from "../src/server/images";
it("rejects unsupported or oversized uploads even when named as a photo", async () => {
  expect(
    (
      await encodeImage(
        new File([new Uint8Array(5 * 1024 * 1024 + 1)], "photo.png"),
        { position: "centre" },
      )
    ).error,
  ).toBeDefined();
  const svg = new File(
    [
      '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>',
    ],
    "photo.png",
    { type: "image/png" },
  );
  expect((await encodeImage(svg, { position: "centre" })).error).toContain(
    "JPEG",
  );
});
it("produces metadata-free WebP and applies the free-photo size limit", async () => {
  const bytes = await sharp({
    create: { width: 20, height: 20, channels: 3, background: "#702d44" },
  })
    .withMetadata()
    .png()
    .toBuffer();
  const file = new File([new Uint8Array(bytes)], "photo.png");
  const encoded = await encodeImage(file, {
    position: "centre",
    fit: "inside",
    maxBytes: 524288,
  });
  expect(encoded.bytes).toBeDefined();
  const meta = await sharp(encoded.bytes!).metadata();
  expect(meta.format).toBe("webp");
  expect(meta.exif).toBeUndefined();
  expect(meta.icc).toBeUndefined();
  expect(
    (await encodeImage(file, { position: "centre", maxBytes: 1 })).error,
  ).toBeDefined();
});

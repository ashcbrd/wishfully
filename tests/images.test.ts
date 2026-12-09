import { it, expect, vi } from "vitest";
import sharp from "sharp";
import QRCode from "qrcode";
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
it("preserves payment QR pixels and dimensions losslessly without metadata", async () => {
  const png = await QRCode.toBuffer("WISHFULLY-TEST-NOT-A-PAYMENT", {
    width: 1803,
    margin: 4,
  });
  const file = new File([new Uint8Array(png)], "receiving.png", {
    type: "image/png",
  });
  const result = await encodeImage(file, {
    position: "centre",
    paymentQr: true,
    maxBytes: 524288,
  });
  expect(result.bytes).toBeDefined();
  expect(await sharp(result.bytes!).metadata()).toMatchObject({
    width: 1803,
    height: 1803,
    format: "webp",
  });
  const before = await sharp(png).removeAlpha().raw().toBuffer();
  const after = await sharp(result.bytes!).removeAlpha().raw().toBuffer();
  expect(after.equals(before)).toBe(true);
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
  expect(meta.width).toBe(20);
  expect(meta.height).toBe(20);
  expect(
    (await encodeImage(file, { position: "centre", maxBytes: 1 })).error,
  ).toBeDefined();
});

it("automatically fits a detailed photo into its storage budget", async () => {
  const pixels = new Uint8Array(1600 * 1000 * 3);
  let seed = 37;
  for (let index = 0; index < pixels.length; index++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    pixels[index] = seed >>> 24;
  }
  const source = await sharp(pixels, {
    raw: { width: 1600, height: 1000, channels: 3 },
  })
    .png()
    .toBuffer();
  const result = await encodeImage(
    new File([new Uint8Array(source)], "detailed.png"),
    {
      position: "centre",
      fit: "inside",
      maxBytes: 524288,
    },
  );
  expect(result.error).toBeUndefined();
  expect(result.bytes!.byteLength).toBeLessThanOrEqual(524288);
  const metadata = await sharp(result.bytes!).metadata();
  expect(metadata.width).toBeLessThanOrEqual(1600);
  expect(metadata.height).toBeLessThanOrEqual(1000);
  expect(metadata.exif).toBeUndefined();
});

it("rejects corrupt input and small compressed images with excessive decoded pixels", async () => {
  const bomb = await sharp({
    create: { width: 5000, height: 5000, channels: 3, background: "white" },
  })
    .png()
    .toBuffer();
  expect(bomb.byteLength).toBeLessThan(5 * 1024 * 1024);
  for (const bytes of [Buffer.from("not a real image"), bomb]) {
    await expect(
      encodeImage(
        new File([new Uint8Array(bytes)], "photo.png", { type: "image/png" }),
        { position: "centre" },
      ),
    ).rejects.toThrow();
  }
});

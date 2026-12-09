import { expect, it, vi } from "vitest";
import sharp from "sharp";
import { wishlistThemeIds, wishlistThemes } from "@/domain/wishlist-theme";
vi.mock("server-only", () => ({}));
import {
  renderHomepageShareImage,
  renderPersonalShareImage,
} from "@/server/social-preview";

it("renders the homepage and all saved palettes as complete social PNGs", async () => {
  const home = await renderHomepageShareImage();
  expect(await sharp(home).metadata()).toMatchObject({
    format: "png",
    width: 1200,
    height: 630,
  });
  for (const theme of wishlistThemeIds) {
    const png = await renderPersonalShareImage("Mia’s birthday wishes", theme);
    expect(await sharp(png).metadata()).toMatchObject({
      format: "png",
      width: 1200,
      height: 630,
    });
    const corner = await sharp(png)
      .extract({ left: 0, top: 0, width: 1, height: 1 })
      .removeAlpha()
      .raw()
      .toBuffer();
    expect(corner.toString("hex")).toBe(wishlistThemes[theme].accent.slice(1));
  }
}, 30000);

it("fits maximum-length titles and literal markup within the heading area", async () => {
  const reference = await renderPersonalShareImage(
    "Mia’s birthday wishes",
    "wishfully",
  );
  const baseline = await sharp(reference).removeAlpha().raw().toBuffer();
  for (const title of [
    "W".repeat(120),
    "Christmas wishes for our friends and family. ".repeat(3).slice(0, 120),
    'José & Ana <svg><rect fill="red"/></svg>',
  ]) {
    const rendered = await renderPersonalShareImage(title, "wishfully");
    const pixels = await sharp(rendered).removeAlpha().raw().toBuffer();
    let changed = 0;
    const angle = (3 * Math.PI) / 180;
    for (let y = 0; y < 630; y++)
      for (let x = 0; x < 1200; x++) {
        const offset = (y * 1200 + x) * 3;
        if (
          pixels
            .subarray(offset, offset + 3)
            .equals(baseline.subarray(offset, offset + 3))
        )
          continue;
        changed++;
        // Undo the paper's rotation. Only its title region may change.
        const localX =
          544 + (x - 544) * Math.cos(angle) - (y - 315) * Math.sin(angle);
        const localY =
          315 + (x - 544) * Math.sin(angle) + (y - 315) * Math.cos(angle);
        if (localX < 106 || localX > 850 || localY < 240 || localY > 433)
          throw new Error(`Title crossed its safe area at ${x},${y}`);
      }
    expect(changed).toBeGreaterThan(1000);
  }
}, 30000);

it("rejects empty and overlong titles before image rendering", () => {
  for (const title of ["", "  ", "W".repeat(121)])
    expect(() => renderPersonalShareImage(title, "wishfully")).toThrow(
      "Invalid social preview title",
    );
});

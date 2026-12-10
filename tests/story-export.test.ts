import { expect, it, vi } from "vitest";
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
vi.mock("server-only", () => ({}));
import { renderStoryExport } from "../src/graphics/story-export";
import { storyDesigns } from "../src/domain/story-designs";
import { wishlistThemeIds } from "../src/domain/wishlist-theme";
import { isFreeStoryDesign } from "../src/domain/design-access";

it("renders the account compositions at full Story dimensions using bundled fonts and assets", async () => {
  for (const design of storyDesigns.filter(
    (item) => !isFreeStoryDesign(item.id),
  )) {
    const png = await renderStoryExport(
      design.id,
      {
        label: "Birthday wishes",
        headline: "A few things I’d love",
        note: "A little inspiration, if you’re looking for ideas.",
      },
      "wishfully",
      "https://example.test/wishlists/" + "a".repeat(36),
    );
    const meta = await sharp(png).metadata();
    expect([meta.width, meta.height, meta.format]).toEqual([1080, 1920, "png"]);
  }
}, 60000);

if (process.env.GENERATE_STORY_THUMBNAILS === "1")
  it("generates the public sample thumbnails without any user data", async () => {
    for (const theme of wishlistThemeIds)
      for (const design of storyDesigns.filter(
        (item) => !isFreeStoryDesign(item.id),
      )) {
        const directory = join(
          process.cwd(),
          "public/brand/story-thumbnails",
          theme,
        );
        await mkdir(directory, { recursive: true });
        const png = await renderStoryExport(
          design.id,
          {
            label: "A little hint",
            headline: "A few things I’d love",
            note: "A little inspiration, if you’re looking for ideas.",
          },
          theme,
          "https://wishfully.me",
          216,
        );
        await writeFile(
          join(directory, design.id + ".webp"),
          await sharp(png).webp({ quality: 80 }).toBuffer(),
        );
      }
  }, 120000);

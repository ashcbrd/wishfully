import { expect, it, vi } from "vitest";
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
vi.mock("server-only", () => ({}));
import {
  renderStoryExport,
  renderStoryPreview,
} from "../src/graphics/story-export";
import { storyDesigns } from "../src/domain/story-designs";
import { wishlistThemeIds } from "../src/domain/wishlist-theme";
import { isFreeStoryDesign } from "../src/domain/design-access";

it("renders personalized, reduced-size previews distinct from downloadable Stories", async () => {
  const text = {
    label: "Birthday wishes",
    headline: "Ana’s wishlist",
    note: "A few ideas for my birthday",
  };
  for (const { id } of storyDesigns.filter(
    (design) => !isFreeStoryDesign(design.id),
  )) {
    const preview = await renderStoryPreview(id, text, "ocean");
    const metadata = await sharp(preview).metadata();
    expect([metadata.width, metadata.height]).toEqual([432, 768]);
    // Even with identical dimensions and QR text, the proof has a baked-in mark.
    const unmarked = await renderStoryExport(
      id,
      text,
      "ocean",
      "Wishfully design preview. Sign in to download your Story.",
      432,
    );
    expect(preview.equals(unmarked)).toBe(false);
  }
  const original = await renderStoryPreview("letter", text, "ocean");
  expect(
    original.equals(
      await renderStoryPreview(
        "letter",
        { ...text, headline: "Ben’s graduation" },
        "ocean",
      ),
    ),
  ).toBe(false);
  expect(
    original.equals(await renderStoryPreview("letter", text, "lilac")),
  ).toBe(false);
}, 60000);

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
    if (
      process.env.STORY_PROOF_DIR &&
      ["velvet", "daydream", "conservatory", "christmas"].includes(design.id)
    ) {
      await mkdir(process.env.STORY_PROOF_DIR, { recursive: true });
      await writeFile(
        join(process.env.STORY_PROOF_DIR, design.id + ".png"),
        png,
      );
    }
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

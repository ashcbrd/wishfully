import { brandArtwork } from "@/components/brand-artwork";
import type { WishlistTheme } from "@/domain/wishlist-theme";
import { wishlistThemes } from "./wishlist-theme";
import {
  defaultStoryText,
  isStoryTextValid,
  type StoryDesign,
  type StoryText,
} from "@/domain/story-designs";
import { drawFreeStory } from "./draw-free-story";
import { isFreeStoryDesign } from "@/domain/design-access";

const loadError =
  "The Story image could not load. Check your connection and try again.";

async function loadImage(path: string, signal: AbortSignal) {
  const response = await fetch(path, { signal }).catch(() => {
    throw new Error(loadError);
  });
  if (!response.ok)
    throw new Error(
      response.status === 404 && path.startsWith("/api/wishlist-qr/")
        ? "This wishlist is no longer available. Its Story image cannot be created."
        : loadError,
    );
  const url = URL.createObjectURL(await response.blob());
  try {
    const image = new Image();
    image.src = url;
    await image.decode().catch(() => {
      throw new Error(loadError);
    });
    signal.throwIfAborted();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Free exports stay on the device. Account exports validate the same text on the server.
function cleanText(text: StoryText, wishlistTitle: string): StoryText {
  if (!isStoryTextValid(text))
    throw new Error(
      "Shorten the highlighted text before downloading your Story.",
    );
  return {
    label: text.label.trim(),
    headline: text.headline.trim() || wishlistTitle,
    note: text.note.trim(),
  };
}

/** Only the public QR endpoint is used. Never accept an editing URL or payment QR. */
export async function createStoryRenderer(
  slug: string,
  title: string,
  signal: AbortSignal,
) {
  if (!/^[a-f0-9]{36}$/.test(slug)) throw new Error("Wishlist unavailable.");
  const font = getComputedStyle(document.body).fontFamily;
  // Canvas does not inherit CSS fonts. Load the UI's bundled face only: Next's
  // fallback face depends on local Arial, which is absent on some devices.
  // Keep the full family stack for drawing characters outside the primary face.
  const primaryFont = font.split(",")[0]!.trim();
  const fontReady = Promise.all(
    [400, 500, 600, 700, 800].map((weight) =>
      document.fonts.load(`${weight} 32px ${primaryFont}`),
    ),
  ).catch(() => {
    throw new Error(loadError);
  });
  const [[qr, gift, heart, seal, envelope, ribbon]] = await Promise.all([
    Promise.all([
      loadImage(`/api/wishlist-qr/${slug}`, signal),
      ...(["gift", "heart", "seal", "envelope", "ribbon"] as const).map(
        (name) => loadImage(brandArtwork[name], signal),
      ),
    ]),
    fontReady,
  ]);
  signal.throwIfAborted();
  // Remove only white backing pixels. The black modules and four-module quiet
  // zone stay intact, with the light paper beneath supplying their contrast.
  const qrInk = document.createElement("canvas");
  qrInk.width = qr.naturalWidth;
  qrInk.height = qr.naturalHeight;
  const ink = qrInk.getContext("2d");
  if (!ink || qrInk.width !== 512 || qrInk.height !== 512)
    throw new Error(loadError);
  ink.drawImage(qr, 0, 0);
  const pixels = ink.getImageData(0, 0, 512, 512);
  for (let i = 0; i < pixels.data.length; i += 4) {
    if (
      pixels.data[i] === 255 &&
      pixels.data[i + 1] === 255 &&
      pixels.data[i + 2] === 255
    )
      pixels.data[i + 3] = 0;
  }
  ink.putImageData(pixels, 0, 0);
  function draw(
    design: StoryDesign,
    width: number,
    text: StoryText,
    theme: WishlistTheme,
  ) {
    const canvas = document.createElement("canvas");
    canvas.style.fontFamily = font;
    canvas.width = width;
    canvas.height = (width * 16) / 9;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser could not create the image.");
    context.scale(width / 1080, width / 1080);
    drawFreeStory(
      context,
      design,
      cleanText(text, title),
      { gift, heart, seal, envelope, ribbon },
      qrInk,
      wishlistThemes[theme],
    );
    return canvas;
  }
  return {
    thumbnail: (design: StoryDesign, theme: WishlistTheme) =>
      isFreeStoryDesign(design)
        ? draw(design, 216, defaultStoryText, theme).toDataURL("image/png")
        : `/brand/story-thumbnails/${theme}/${design}.webp`,
    render: async (
      design: StoryDesign,
      text: StoryText,
      theme: WishlistTheme,
      options: { preview?: boolean; signal?: AbortSignal } = {},
    ): Promise<Blob> => {
      if (!isFreeStoryDesign(design)) {
        const response = await fetch(
          `/api/wishlist-story/${slug}${options.preview ? "?preview=1" : ""}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ design, text, theme }),
            signal: options.signal
              ? AbortSignal.any([signal, options.signal])
              : signal,
            cache: "no-store",
          },
        );
        if (!response.ok) {
          const body = (await response.json().catch(() => null)) as {
            message?: string;
          } | null;
          throw new Error(
            body?.message ??
              "Your Story could not be created. Please try again.",
          );
        }
        return response.blob();
      }
      return new Promise<Blob>((resolve, reject) => {
        draw(design, 1080, text, theme).toBlob((blob) => {
          if (blob) resolve(blob);
          else
            reject(
              new Error("The image could not be saved. Please try again."),
            );
        }, "image/png");
      });
    },
  };
}

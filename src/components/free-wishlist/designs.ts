import type { WishlistCover } from "@/domain/wishlist-appearance";
import { brandArtwork } from "@/components/brand-artwork";

/** Presentation metadata shared by the chooser and the public renderer. */
export const wishlistDesigns: Record<
  WishlistCover,
  {
    name: string;
    artwork: string;
    note: string;
  }
> = {
  velvet: {
    name: "Velvet Invitation",
    artwork: brandArtwork.envelope,
    note: "An invitation sealed with love.",
  },
  daydream: {
    name: "Daydream Club",
    artwork: "/artwork/collection/daydream.webp",
    note: "Little wishes. Big daydreams.",
  },
  conservatory: {
    name: "The Conservatory",
    artwork: "/artwork/collection/conservatory.webp",
    note: "Good things, gently gathered.",
  },
  christmas: {
    name: "Pasko, With Love",
    artwork: "/artwork/collection/christmas.webp",
    note: "A little Christmas, a lot of love.",
  },
  gifts: {
    name: "Unwrapped",
    artwork: "/brand/og-v3/ribbon.png",
    note: "A little gift before the gifts.",
  },
  hearts: {
    name: "With love",
    artwork: brandArtwork.envelope,
    note: "A note to your favourite people.",
  },
  minimal: {
    name: "The wish edit",
    artwork: brandArtwork.heart,
    note: "A clean page for your favourite things.",
  },
  keepsake: {
    name: "Little keepsake",
    artwork: brandArtwork.gift,
    note: "Soft paper and little things to love.",
  },
  journal: {
    name: "Wish journal",
    artwork: brandArtwork.seal,
    note: "Your note beside your collection.",
  },
  evening: {
    name: "After hours",
    artwork: "/brand/og-v3/ribbon.png",
    note: "Rich color, with room for every wish.",
  },
};

import { textLength } from "./text-limits";

export const storyDesigns = [
  {
    id: "unwrapped",
    style: "illustrated",
    name: "Unwrapped",
    colour: "#fff9ee",
    description: "A sculptural ribbon and an oversized rounded gift tag.",
    qr: {
      offsetY: -70,
      x: 475,
      y: 1215,
      size: 480,
      angle: 4,
      cx: 715,
      cy: 1460,
    },
  },
  {
    id: "poster",
    style: "illustrated",
    name: "Make a wish",
    colour: "#702d44",
    description: "An offbeat poster with a gift breaking the frame.",
    qr: {
      offsetY: -45,
      x: 97,
      y: 1160,
      size: 520,
      angle: 2,
      cx: 360,
      cy: 1450,
    },
  },
  {
    id: "letter",
    style: "illustrated",
    name: "From me, with love",
    colour: "#fff9ee",
    description: "A wishlist tucked into an actual letter.",
    qr: {
      offsetY: 0,
      x: 270,
      y: 780,
      size: 480,
      angle: -7,
      cx: 510,
      cy: 1020,
    },
  },
  {
    id: "edit",
    style: "illustrated",
    name: "The wish edit",
    colour: "#fff9ee",
    description: "A ribbon heart, a small story, a stamp to scan.",
    qr: {
      offsetY: -70,
      x: 550,
      y: 1190,
      size: 480,
      angle: 3,
      cx: 790,
      cy: 1460,
    },
  },
  {
    id: "ribbon-note",
    style: "illustrated",
    name: "Ribbon note",
    colour: "#702d44",
    description: "A rich background, flowing ribbon and generous scan area.",
    qr: {
      offsetY: -50,
      x: 260,
      y: 1090,
      size: 560,
      angle: -2,
      cx: 540,
      cy: 1380,
    },
  },
  {
    id: "sunny-parcel",
    style: "illustrated",
    name: "Sunny parcel",
    colour: "#fff9ee",
    description: "A bright gift with a soft paper tag tucked in front.",
    qr: {
      offsetY: -50,
      x: 465,
      y: 1090,
      size: 520,
      angle: 4,
      cx: 725,
      cy: 1385,
    },
  },
  {
    id: "heart-note",
    style: "illustrated",
    name: "Signed with love",
    colour: "#fff9ee",
    description: "A ribbon heart peeking from a soft paper note.",
    qr: {
      offsetY: -70,
      x: 255,
      y: 1100,
      size: 540,
      angle: -3,
      cx: 540,
      cy: 1380,
    },
  },
  {
    id: "keepsake",
    style: "illustrated",
    name: "Little keepsake",
    colour: "#fff9ee",
    description: "A heart seal and a keepsake card for your wishes.",
    qr: {
      offsetY: 0,
      x: 235,
      y: 1090,
      size: 560,
      angle: 0,
      cx: 0,
      cy: 0,
    },
  },
  {
    id: "quiet-wishes",
    style: "minimal",
    name: "The personal edit",
    colour: "#fff9ee",
    description: "Big type, a quiet margin and one small ribbon heart.",
    qr: {
      offsetY: 0,
      x: 420,
      y: 1080,
      size: 600,
      angle: 0,
      cx: 0,
      cy: 0,
    },
  },
  {
    id: "soft-arch",
    style: "minimal",
    name: "Soft fold",
    colour: "#fff9ee",
    description: "A warm paper note with a softly curled corner.",
    qr: {
      offsetY: 0,
      x: 220,
      y: 1040,
      size: 620,
      angle: 0,
      cx: 0,
      cy: 0,
    },
  },
  {
    id: "little-heart",
    style: "minimal",
    name: "Ribbon tag",
    colour: "#702d44",
    description: "One oversized gift tag, threaded with a soft ribbon.",
    qr: {
      offsetY: 0,
      x: 265,
      y: 1140,
      size: 550,
      angle: 0,
      cx: 0,
      cy: 0,
    },
  },
  {
    id: "after-hours",
    style: "minimal",
    name: "After hours",
    colour: "#702d44",
    description: "A tonal ribbon, open typography and a small paper note.",
    qr: {
      offsetY: 0,
      x: 370,
      y: 1070,
      size: 575,
      angle: -3,
      cx: 660,
      cy: 1390,
    },
  },
] as const;

export type StoryDesign = (typeof storyDesigns)[number]["id"];
export type StoryQR = (typeof storyDesigns)[number]["qr"];
export type StoryText = { label: string; headline: string; note: string };

export const defaultStoryText: StoryText = {
  label: "A little hint",
  headline: "",
  note: "A few things I’d love, if you’re looking for ideas.",
};

export const storyTextLimits = { label: 36, headline: 120, note: 100 } as const;

export function isStoryTextValid(text: StoryText) {
  return (Object.keys(storyTextLimits) as (keyof StoryText)[]).every(
    (key) => textLength(text[key]) <= storyTextLimits[key],
  );
}

export const storyLabelSuggestions = [
  "My Christmas wishes",
  "Birthday wishes",
  "For our little one",
  "Just because",
];

export const storyDesignIds = storyDesigns.map((design) => design.id) as [
  StoryDesign,
  ...StoryDesign[],
];

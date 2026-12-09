import { textLength } from "@/domain/text-limits";

export const storyDesigns = [
  {
    id: "ribbon",
    style: "illustrated",
    name: "Gift wrap",
    colour: "#ed95b5",
    description: "A wrapped gift note",
    qr: { left: 390, top: 1060 },
  },
  {
    id: "heart",
    style: "illustrated",
    name: "With love",
    colour: "#f4cad9",
    description: "A letter from the heart",
    qr: { left: 140, top: 1060 },
  },
  {
    id: "party",
    style: "illustrated",
    name: "Celebration",
    colour: "#702d44",
    description: "Your own celebration ticket",
    qr: { left: 120, top: 1070 },
  },
  {
    id: "merry",
    style: "illustrated",
    name: "Merry wishes",
    colour: "#f8df74",
    description: "A Christmas postcard",
    qr: { left: 284, top: 1050 },
  },
  {
    id: "essential",
    style: "minimal",
    name: "Essential",
    colour: "#fff9ee",
    description: "Minimal, with warm paper and centered lettering",
    qr: { left: 284, top: 1080 },
  },
  {
    id: "color-note",
    style: "minimal",
    name: "Color note",
    colour: "#702d44",
    description: "Minimal, with bold color and a light QR panel",
    qr: { left: 284, top: 1104 },
  },
] as const;

export type StoryDesign = (typeof storyDesigns)[number]["id"];
export type MinimalStoryDesign = Extract<
  (typeof storyDesigns)[number],
  { style: "minimal" }
>["id"];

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

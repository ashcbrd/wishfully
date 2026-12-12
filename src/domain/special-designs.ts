/** Shared names and season boundary; entitlement decisions run on the server. */
export const referralDesigns = ["velvet", "daydream", "conservatory"] as const;
const specialDesigns = [...referralDesigns, "christmas"] as const;
export type SpecialDesign = (typeof specialDesigns)[number];
export const referralGoal = 3;
const christmasEndsAt = "2027-01-07T00:00:00+08:00";
export const christmasAvailable = (now = Date.now()) =>
  now < Date.parse(christmasEndsAt);
export const isSpecialDesign = (value: string): value is SpecialDesign =>
  specialDesigns.some((id) => id === value);
const isReferralDesign = (value: string) =>
  referralDesigns.some((id) => id === value);
export const specialPalettes = {
  velvet: {
    accent: "#702d44",
    soft: "#f4cad9",
    medium: "#d28da4",
    highlight: "#e8c77f",
    paper: "#fff8eb",
    ink: "#482e35",
  },
  daydream: {
    accent: "#334ba0",
    soft: "#e8edff",
    medium: "#c6c3f0",
    highlight: "#f6db7d",
    paper: "#fffbed",
    ink: "#263775",
  },
  conservatory: {
    accent: "#28523c",
    soft: "#e9efdf",
    medium: "#a7bb91",
    highlight: "#e4c178",
    paper: "#fff9ed",
    ink: "#254837",
  },
  christmas: {
    accent: "#ae2d3c",
    soft: "#e6ecdf",
    medium: "#acc4a4",
    highlight: "#f0cc74",
    paper: "#fff8e9",
    ink: "#173f30",
  },
} as const;

export const specialDesignLocked = (
  design: string,
  unlocked: SpecialDesign[],
) => isSpecialDesign(design) && !unlocked.includes(design);
export const designAccessLabel = (design: string) =>
  isReferralDesign(design)
    ? "Unlock with 3 referrals"
    : design === "christmas"
      ? "Christmas · free account"
      : "Free with an account";

export const designIsLocked = (
  design: string,
  member: boolean,
  unlocked: SpecialDesign[],
  isFree: (value: string) => boolean,
) => (!member && !isFree(design)) || specialDesignLocked(design, unlocked);

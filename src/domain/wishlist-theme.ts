export const wishlistThemeIds = [
  "wishfully",
  "ocean",
  "sage",
  "lilac",
  "sunshine",
  "clay",
] as const;
export type WishlistTheme = (typeof wishlistThemeIds)[number];

export type WishlistPalette = {
  name: string;
  accent: string;
  soft: string;
  medium: string;
  highlight: string;
  paper: string;
};

export const wishlistThemes: Record<WishlistTheme, WishlistPalette> = {
  wishfully: {
    name: "Wishfully",
    accent: "#702d44",
    soft: "#f4cad9",
    medium: "#ed95b5",
    highlight: "#f8df74",
    paper: "#fff9ee",
  },
  ocean: {
    name: "Ocean",
    accent: "#214e6b",
    soft: "#dcecf4",
    medium: "#93c6dc",
    highlight: "#f5df9d",
    paper: "#f5fafc",
  },
  sage: {
    name: "Sage",
    accent: "#345843",
    soft: "#dfeadd",
    medium: "#acc7aa",
    highlight: "#f2dda0",
    paper: "#fafbf4",
  },
  lilac: {
    name: "Lilac",
    accent: "#57406d",
    soft: "#e9dff2",
    medium: "#c3a9db",
    highlight: "#f7dfa5",
    paper: "#fcf8ff",
  },
  sunshine: {
    name: "Sunshine",
    accent: "#674515",
    soft: "#faedbd",
    medium: "#f3cf70",
    highlight: "#f5d4b7",
    paper: "#fffaf0",
  },
  clay: {
    name: "Clay",
    accent: "#783e2d",
    soft: "#f3dfd3",
    medium: "#dda88d",
    highlight: "#f2da99",
    paper: "#fff8f2",
  },
};

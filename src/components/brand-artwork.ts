/** Shared artwork URLs keep every surface on the same cache revision. */
const directory = "/artwork/soft-edges-v2";
export const brandArtwork = {
  envelope: `${directory}/envelope.webp`,
  gift: `${directory}/gift.webp`,
  heart: `${directory}/heart.webp`,
  link: `${directory}/link.webp`,
  calendar: `${directory}/calendar.webp`,
  seal: `${directory}/seal.webp`,
  ribbon: `${directory}/ribbon.webp`,
} as const;

/** The same lightly rounded sparkle is drawn in SVG and exported Stories. */
export const brandSparkPath =
  "M-0.485,-48.06 Q0,-50 0.497,-48.063 L9.503,-12.937 Q10,-11 11.928,-10.47 L48.072,-0.53 Q50,0 48.06,0.485 L11.94,9.515 Q10,10 9.515,11.94 L0.485,48.06 Q0,50 -0.485,48.06 L-9.515,11.94 Q-10,10 -11.94,9.515 L-48.06,0.485 Q-50,0 -48.06,-0.485 L-11.94,-9.515 Q-10,-10 -9.515,-11.94 Z";

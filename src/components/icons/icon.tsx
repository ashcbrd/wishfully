import glyphs from "./glyphs.json";
import styles from "./icons.module.css";

const tones: Record<string, string> = {
  ink: "currentColor",
  fold: "currentColor",
  paper: "var(--icon-paper)",
  pink: "var(--icon-pink)",
  yellow: "var(--icon-yellow)",
};

type IconProps = {
  name: keyof typeof glyphs;
  className?: string;
};

/** Original paper-cut glyphs with softly rounded joins for 18–24px UI. The enclosing control supplies its label. */
export function Icon({ name, className }: IconProps) {
  return (
    <svg
      className={[styles.glyph, className].filter(Boolean).join(" ")}
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fillRule="evenodd"
      aria-hidden="true"
      focusable="false"
    >
      {glyphs[name].map(({ d, tone }, index) => (
        <path
          key={index}
          d={d}
          fill={tones[tone]}
          opacity={tone === "fold" ? 0.4 : undefined}
        />
      ))}
    </svg>
  );
}

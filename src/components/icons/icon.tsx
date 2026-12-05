import paths from "./paths.json";

type IconProps = {
  name: keyof typeof paths;
  className?: string;
};

/** Custom Wishfully artwork. Decorative: the enclosing control provides its label. */
export function Icon({ name, className }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={paths[name]} />
    </svg>
  );
}

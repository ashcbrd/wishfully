import { BrandSymbol } from "./icons/brand-symbol";

export function PageIntro({
  eyebrow,
  title,
  children,
  icon = "gift",
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
  icon?: "gift" | "envelope" | "calendar" | "seal";
}) {
  return (
    <div className="page-heading">
      <div className="intro-kicker">
        <span className="page-symbol">
          <BrandSymbol name={icon} />
        </span>
        <p className="eyebrow">{eyebrow}</p>
      </div>
      <h1>{title}</h1>
      {children}
    </div>
  );
}

export function CelebrationPanel({ children }: { children: React.ReactNode }) {
  return (
    <div className="celebration-panel">
      <div className="celebration-copy">{children}</div>
      <div className="celebration-photo">
        <img
          src="/hero/people-birthday-natural-v2.png"
          alt="Friends celebrating a birthday with a thoughtfully chosen gift"
          width={1672}
          height={941}
        />
      </div>
      <p className="celebration-caption">
        Good company. Thoughtful gifts. Happy memories.
      </p>
    </div>
  );
}

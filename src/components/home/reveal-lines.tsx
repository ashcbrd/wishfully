import { Children, type ReactNode } from "react";

/** Keeps complete readable text in the heading while revealing each authored line. */
export function RevealLines({ children }: { children: ReactNode }) {
  return Children.map(children, (line) => (
    <span className="motion-line">
      <span className="motion-line-inner" data-motion-part>
        {line}{" "}
      </span>
    </span>
  ));
}

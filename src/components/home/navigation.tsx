"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

const links = [
  ["#how-it-works", "How it works"],
  ["#occasions", "Occasions"],
  ["/guides", "Guides"],
  ["/wishlists/mine", "My wishlists"],
  ["#questions", "FAQs"],
] as const;

export function HomeNavigation({ mobile = false }: { mobile?: boolean }) {
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (!mobile) return;
    const dismiss = (event: PointerEvent) => {
      if (menu.current && !menu.current.contains(event.target as Node))
        menu.current.open = false;
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [mobile]);
  const navigation = (
    <nav
      className={mobile ? "mobile-nav" : "center-nav"}
      aria-label={mobile ? "Mobile navigation" : "Main navigation"}
    >
      {links.map(([href, label]) => (
        <Link key={href} href={href}>
          {label}
        </Link>
      ))}
    </nav>
  );
  return mobile ? (
    <details
      className="mobile-menu"
      ref={menu}
      onClick={(event) => {
        if ((event.target as HTMLElement).closest("a") && menu.current)
          menu.current.open = false;
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && menu.current) {
          menu.current.open = false;
          menu.current.querySelector("summary")?.focus();
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget) && menu.current)
          menu.current.open = false;
      }}
    >
      <summary>Menu</summary>
      {navigation}
    </details>
  ) : (
    navigation
  );
}

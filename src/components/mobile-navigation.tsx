"use client";

import Link from "next/link";
import { useNavigationDisclosure } from "./use-navigation-disclosure";
import { Icon } from "./icons/icon";
import styles from "./mobile-navigation.module.css";

export function MobileNavigation({
  links,
  currentPath,
}: {
  links: readonly { href: string; label: string }[];
  currentPath?: string;
}) {
  const { open, setOpen, root, button, id, onKeyDown, onBlur } =
    useNavigationDisclosure(true);
  return (
    <div
      className={`${styles.root} mobile-menu`}
      ref={root}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
    >
      <button
        ref={button}
        type="button"
        className={styles.toggle}
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <Icon name={open ? "close" : "menu"} />
      </button>
      {open && (
        <nav id={id} className={styles.panel} aria-label="Mobile navigation">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={currentPath === href ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}

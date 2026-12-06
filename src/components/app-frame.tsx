"use client";

import { eventsEnabled } from "@/domain/launch";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** Navigation is presentation only. Server and database boundaries authorize every action. */
export function AppFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/") return children;
  const freeWishlist = pathname.startsWith("/wishlists/");
  const guest =
    /^\/(w|wishlist|i|manage|respond|reservations|recover)(\/|$)/.test(
      pathname,
    );
  const utility =
    /^\/(account|auth|recover|reservations|manage|respond|payments|privacy|admin)(\/|$)/.test(
      pathname,
    );
  const links = !eventsEnabled
    ? [
        { href: "/wishlists/new", label: "Create a free wishlist" },
        { href: "/wishlists/mine", label: "My wishlists" },
      ]
    : freeWishlist
      ? [
          { href: "/wishlists/new", label: "Create a free wishlist" },
          { href: "/new", label: "Create an invitation" },
          { href: "/wishlists/mine", label: "My wishlists" },
        ]
      : guest
        ? [
            { href: "/reservations", label: "My reservations" },
            { href: "/new", label: "Create an invitation" },
          ]
        : [
            { href: "/dashboard", label: "My events" },
            { href: "/new", label: "Create invitation" },
            { href: "/account", label: "Account" },
          ];
  return (
    <div className={`app-shell${guest ? " guest-shell" : ""}`}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="app-header">
        <Link className="wordmark" href="/" aria-label="Wishfully home">
          wishfully<span aria-hidden="true">.</span>
        </Link>
        <nav
          aria-label={
            !eventsEnabled || freeWishlist
              ? "Wishlist navigation"
              : guest
                ? "Guest navigation"
                : "Host navigation"
          }
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </header>
      <main id="main" className={utility ? "utility-page" : undefined}>
        {children}
      </main>
      <footer className="app-footer">
        <p>
          {eventsEnabled
            ? "Wishlists and invitations, made easy to share."
            : "A little help choosing a gift you’ll love."}
        </p>
        <nav aria-label="Footer navigation">
          <Link href="/privacy">Privacy and retention</Link>
          <Link href="/guides">Wishlist guides</Link>
          {eventsEnabled && (
            <>
              <Link href="/recover">Recover a reservation</Link>
              <Link href="/login">Host sign in</Link>
            </>
          )}
        </nav>
      </footer>
    </div>
  );
}

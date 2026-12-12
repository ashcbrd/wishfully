"use client";

import { isCustomWishlistPath } from "@/domain/wishlist-link";
import { eventsEnabled } from "@/domain/launch";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MobileNavigation } from "./mobile-navigation";
import { BrandLogo } from "./brand-logo";
import { AccountMenu, ProfileProvider } from "./account-menu";
import type { NavigationProfile } from "@/domain/profile";

/** Navigation is presentation only. Server and database boundaries authorize every action. */
export function AppFrame({
  children,
  profile,
}: {
  children: React.ReactNode;
  profile: NavigationProfile | null;
}) {
  return (
    <ProfileProvider value={profile}>
      <Frame profile={profile}>{children}</Frame>
    </ProfileProvider>
  );
}

function Frame({
  children,
  profile,
}: {
  children: React.ReactNode;
  profile: NavigationProfile | null;
}) {
  const pathname = usePathname();
  if (pathname === "/") return children;
  const publicWishlist =
    /^\/wishlists\/(?:[a-f0-9]{36}|sample\/[^/]+)$/.test(pathname) ||
    isCustomWishlistPath(pathname);
  const freeWishlist = publicWishlist || pathname.startsWith("/wishlists/");
  const guest =
    /^\/(w|wishlist|i|manage|respond|reservations|recover)(\/|$)/.test(
      pathname,
    );
  const utility =
    /^\/(account|auth|recover|reservations|manage|respond|payments|privacy|admin)(\/|$)/.test(
      pathname,
    );
  const availableLinks = publicWishlist
    ? [{ href: "/wishlists/new", label: "Create wishlist" }]
    : !eventsEnabled
      ? [
          { href: "/wishlists/new", label: "Create wishlist" },
          { href: "/wishlists/mine", label: "My wishlists" },
        ]
      : freeWishlist
        ? [
            { href: "/wishlists/new", label: "Create wishlist" },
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
  const links = [
    ...availableLinks.slice(0, 1),
    ...(!profile ? [{ href: "/login", label: "Sign in" }] : []),
    ...availableLinks.slice(1),
  ].filter(
    (link) =>
      link.href !== "/wishlists/mine" &&
      (!profile || !["/account", "/dashboard"].includes(link.href)),
  );
  return (
    <div
      className={`app-shell${guest ? " guest-shell" : ""}${publicWishlist ? " public-wishlist-shell" : ""}`}
    >
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="app-header">
        <Link className="wordmark" href="/" aria-label="Wishfully home">
          <BrandLogo />
        </Link>
        {!profile && (
          <nav
            className="app-desktop-nav"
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
        )}
        <div className="app-header-actions" data-signed-in={Boolean(profile)}>
          {!profile && (
            <MobileNavigation
              key={pathname}
              links={links}
              currentPath={pathname}
            />
          )}
          <AccountMenu links={links} />
        </div>
      </header>
      <main id="main" className={utility ? "utility-page" : undefined}>
        {children}
      </main>
      <footer className="app-footer">
        <div>
          <Link className="wordmark" href="/" aria-label="Wishfully home">
            <BrandLogo />
          </Link>
          <p>
            {eventsEnabled
              ? "Wishlists and invitations, made easy to share."
              : "A little help choosing a gift you’ll love."}
          </p>
        </div>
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
        {publicWishlist && <div id="public-wishlist-footer-action" />}
      </footer>
    </div>
  );
}

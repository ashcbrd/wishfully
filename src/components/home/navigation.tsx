import Link from "next/link";
import { MobileNavigation } from "../mobile-navigation";
import { useNavigationProfile } from "../account-menu";

export const homeNavigationLinks = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#occasions", label: "Occasions" },
  { href: "/guides", label: "Guides" },
  { href: "#questions", label: "FAQs" },
] as const;

export function HomeNavigation({ mobile = false }: { mobile?: boolean }) {
  const profile = useNavigationProfile();
  if (mobile && profile) return null;
  return mobile ? (
    <MobileNavigation
      links={[
        { href: "/wishlists/new", label: "Create wishlist" },
        { href: "/login", label: "Sign in" },
        ...homeNavigationLinks,
      ]}
    />
  ) : (
    <nav className="center-nav" aria-label="Main navigation">
      {homeNavigationLinks.map(({ href, label }) => (
        <Link key={href} href={href}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

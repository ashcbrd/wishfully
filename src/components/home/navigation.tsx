import Link from "next/link";
import { MobileNavigation } from "../mobile-navigation";
import { useNavigationProfile } from "../account-menu";

const links = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#occasions", label: "Occasions" },
  { href: "/guides", label: "Guides" },
  { href: "/wishlists/mine", label: "My wishlists" },
  { href: "#questions", label: "FAQs" },
] as const;

export function HomeNavigation({ mobile = false }: { mobile?: boolean }) {
  const profile = useNavigationProfile();
  const visibleLinks = profile
    ? links.filter((link) => link.href !== "/wishlists/mine")
    : links;
  return mobile ? (
    <MobileNavigation
      links={[
        { href: "/wishlists/new", label: "Create wishlist" },
        ...visibleLinks,
      ]}
    />
  ) : (
    <nav className="center-nav" aria-label="Main navigation">
      {visibleLinks.map(({ href, label }) => (
        <Link key={href} href={href}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

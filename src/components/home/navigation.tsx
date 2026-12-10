import Link from "next/link";
import { MobileNavigation } from "../mobile-navigation";

const links = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#occasions", label: "Occasions" },
  { href: "/guides", label: "Guides" },
  { href: "/wishlists/mine", label: "My wishlists" },
  { href: "#questions", label: "FAQs" },
] as const;

export function HomeNavigation({ mobile = false }: { mobile?: boolean }) {
  return mobile ? (
    <MobileNavigation links={links} />
  ) : (
    <nav className="center-nav" aria-label="Main navigation">
      {links.map(({ href, label }) => (
        <Link key={href} href={href}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

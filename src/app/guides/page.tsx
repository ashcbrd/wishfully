import Link from "next/link";
import { guides } from "@/content/guides";
import { PageIntro } from "@/components/page-intro";
import { pageMetadata } from "@/server/seo";
export function generateMetadata() {
  return pageMetadata({
    title: "Wishlist guides for gifts, cash and sharing | Wishfully",
    description:
      "Make a Christmas wishlist, add cash gift details and share the right link or QR code. Practical guides to using Wishfully.",
    path: "/guides",
    marketing: true,
  });
}
export default function Guides() {
  return (
    <div className="wishlist-guides">
      <PageIntro
        eyebrow="A HAND WITH YOUR WISHLIST"
        title="Gift ideas, ready to share."
      >
        <p>
          Practical guides to making your list, adding cash gifts and sharing it
          with the people you love.
        </p>
      </PageIntro>
      <div className="guide-list">
        {guides.map((guide) => (
          <article key={guide.slug}>
            <h2>
              <Link href={"/guides/" + guide.slug}>{guide.title}</Link>
            </h2>
            <p>{guide.description}</p>
          </article>
        ))}
      </div>
      <Link className="button-link" href="/wishlists/new">
        Create my free wishlist
      </Link>
    </div>
  );
}

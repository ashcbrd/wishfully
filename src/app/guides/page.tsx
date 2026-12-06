import Link from "next/link";
import { guides } from "@/content/guides";
import { PageIntro } from "@/components/page-intro";
import { pageMetadata } from "@/server/seo";
export function generateMetadata() {
  return pageMetadata({
    title: "Wishlist guides for gifts, cash and sharing | Wishfully",
    description:
      "Need a hand with your wishlist? Learn how to add gift ideas and cash gifts, then share your list by link or QR code.",
    path: "/guides",
    marketing: true,
  });
}
export default function Guides() {
  return (
    <div className="wishlist-guides">
      <PageIntro
        eyebrow="WISHLIST GUIDES"
        title="A little help getting started."
      >
        <p>
          Learn how to make your list, add cash gifts and share it with family
          and friends.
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

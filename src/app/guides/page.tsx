import Link from "next/link";
import { guides } from "@/content/guides";
import Image from "next/image";
import { brandArtwork } from "@/components/brand-artwork";
import { Icon } from "@/components/icons/icon";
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
      <header className="guide-index-intro">
        <div>
          <p className="eyebrow">WISHLIST GUIDES</p>
          <h1>
            A little help
            <br />
            getting started.
          </h1>
          <p>
            Make your list, add cash gifts and share it with family and friends.
          </p>
        </div>
        <Image
          src={brandArtwork.gift}
          width={260}
          height={260}
          sizes="(max-width: 600px) 0px, 220px"
          alt=""
          aria-hidden="true"
        />
      </header>
      <div className="guide-list">
        {guides.map((guide, index) => (
          <article key={guide.slug}>
            <span className="guide-index" aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="guide-list-copy">
              <p className="eyebrow">{guide.topic}</p>
              <h2>
                <Link href={"/guides/" + guide.slug}>{guide.title}</Link>
              </h2>
              <p>{guide.description}</p>
            </div>
            <Icon name="arrow" className="guide-arrow" />
          </article>
        ))}
      </div>
      <div className="guide-index-footer">
        <p>Have a few wishes in mind?</p>
        <Link className="button-link" href="/wishlists/new">
          Create my free wishlist
        </Link>
      </div>
    </div>
  );
}

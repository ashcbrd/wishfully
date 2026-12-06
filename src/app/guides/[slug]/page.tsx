import Link from "next/link";
import { notFound } from "next/navigation";
import { guides } from "@/content/guides";
import { pageMetadata } from "@/server/seo";
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const guide = guides.find((item) => item.slug === slug);
  if (!guide) notFound();
  return pageMetadata({
    title: guide.title.includes("Wishfully")
      ? guide.title
      : guide.title + " | Wishfully",
    description: guide.description,
    path: "/guides/" + guide.slug,
    marketing: true,
  });
}
export default async function GuidePage({ params }: Props) {
  const { slug } = await params;
  const guide = guides.find((item) => item.slug === slug);
  if (!guide) notFound();
  return (
    <article className="wishlist-guide">
      <Link href="/guides">All wishlist guides</Link>
      <header>
        <p className="eyebrow">A WISHFULLY PRODUCT GUIDE</p>
        <h1>{guide.title}</h1>
        <p className="guide-intro">{guide.description}</p>
      </header>
      {guide.sections.map((section) => (
        <section key={section.heading}>
          <h2>{section.heading}</h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {section.steps && (
            <ol>
              {section.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          )}
        </section>
      ))}
      <aside className="guide-next">
        <h2>Have a few ideas in mind?</h2>
        <p>
          Free to use, with no account needed. Add up to 30 gifts. Your list
          expires 30 days after creation.
        </p>
        <Link className="button-link" href="/wishlists/new">
          Create my free wishlist
        </Link>
      </aside>
      <nav aria-label="More wishlist guides">
        <h2>Keep reading</h2>
        <ul>
          {guides
            .filter((item) => item.slug !== slug)
            .map((item) => (
              <li key={item.slug}>
                <Link href={"/guides/" + item.slug}>{item.title}</Link>
              </li>
            ))}
        </ul>
      </nav>
    </article>
  );
}

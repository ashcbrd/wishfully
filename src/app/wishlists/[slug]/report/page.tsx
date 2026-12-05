import { PageIntro } from "@/components/page-intro";
import Link from "next/link";
import { readFreeWishlist } from "@/server/free-wishlists";
import { WishlistUnavailable } from "@/components/free-wishlist/unavailable";
import { Form } from "@/app/forms";
import { reportFreeWishlist } from "../../actions";
export default async function ReportWishlist({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!(await readFreeWishlist(slug))) return <WishlistUnavailable />;
  return (
    <div className="compact-page">
      <PageIntro
        eyebrow="HELP KEEP WISHFULLY KIND"
        title="Report this wishlist"
        icon="shield"
      />
      <p>Let us know about harmful content, impersonation or unsafe links.</p>
      <Form action={reportFreeWishlist.bind(null, slug)} label="Submit report">
        <label>
          What’s wrong?
          <textarea name="reason" maxLength={2000} required />
        </label>
      </Form>
      <Link href={"/wishlists/" + slug}>Back to wishlist</Link>
    </div>
  );
}

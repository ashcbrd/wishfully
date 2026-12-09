import { PageIntro } from "@/components/page-intro";
import Link from "next/link";
import { readFreeWishlist } from "@/server/free-wishlists";
import { WishlistUnavailable } from "@/components/free-wishlist/unavailable";
import { Form } from "@/app/forms";
import { reportFreeWishlist } from "../../actions";
import { TextField } from "@/components/controls/text-field";
import { textLimits } from "@/domain/text-limits";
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
        icon="seal"
      />
      <p>Let us know about harmful content, impersonation or unsafe links.</p>
      <Form action={reportFreeWishlist.bind(null, slug)} label="Submit report">
        <TextField
          label="What’s wrong?"
          multiline
          name="reason"
          maxLength={textLimits.report}
          required
        />
      </Form>
      <Link href={"/wishlists/" + slug}>Back to wishlist</Link>
    </div>
  );
}

import { PageIntro } from "@/components/page-intro";
import Link from "next/link";
import { Draft } from "@/components/draft";
export default function New() {
  return (
    <div className="invitation-create">
      <PageIntro
        eyebrow="MAKE IT YOURS"
        title="Your celebration starts here."
        icon="envelope"
      >
        <p>
          Add the details your guests need. Include a wishlist if you’d like to
          share a few gift ideas.
        </p>
      </PageIntro>
      <Draft />
      <p className="notice">
        Just sharing gift ideas?{" "}
        <Link href="/wishlists/new">
          Create a free wishlist without an account
        </Link>
        .
      </p>
    </div>
  );
}

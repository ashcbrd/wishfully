import { PageIntro } from "@/components/page-intro";
import Link from "next/link";
import { Draft } from "@/components/draft";
export default function New() {
  return (
    <div className="invitation-create">
      <PageIntro
        eyebrow="EVENT INVITATION"
        title="Create your invitation."
        icon="envelope"
      >
        <p>
          Share your event details and let guests tell you if they’re coming.
          You can add a wishlist with gift reservations too.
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

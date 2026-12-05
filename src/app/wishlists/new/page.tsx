import { BrandSymbol } from "@/components/icons/brand-symbol";
import { CelebrationPanel } from "@/components/page-intro";
import { Icon } from "@/components/icons/icon";
import { randomBytes } from "node:crypto";
import Link from "next/link";
import { token } from "@/server/credentials";
import { lastFreeWishlist } from "@/server/free-wishlist-browser";
import { ownedFreeWishlist } from "@/server/free-wishlists";
import { WishlistDetailsFields } from "@/components/free-wishlist/details-fields";
import { Form } from "@/app/forms";
import { createFreeWishlist } from "../actions";
export default async function NewFreeWishlist() {
  const previous = await lastFreeWishlist();
  const saved = previous ? await ownedFreeWishlist(previous) : null;
  return (
    <div className="onboarding-layout free-wishlist-create">
      <CelebrationPanel>
        <div className="page-heading">
          <p className="eyebrow">A LITTLE WISH. A LOVELY SURPRISE.</p>
          <h1>
            Your wishlist.
            <br />
            Ready to share.
          </h1>
          <p>
            A few thoughtful gift ideas, all in one place. Make yours for
            Christmas, a birthday, or just because.
          </p>
          <div className="wishlist-benefits">
            <span>
              <Icon name="check" /> Free
            </span>
            <span>
              <Icon name="check" /> No account
            </span>
            <span>
              <Icon name="check" /> Link + QR code
            </span>
          </div>
        </div>
      </CelebrationPanel>
      <div className="creation-form">
        <div className="form-heading">
          <span className="page-symbol">
            <BrandSymbol name="gift" />
          </span>
          <h2>Let’s make your wishlist.</h2>
          <p>Start with a name. The gift ideas come next.</p>
        </div>
        {saved && (
          <p className="notice">
            You have a wishlist saved in this browser.{" "}
            <Link href={"/wishlists/edit/" + previous}>
              Continue editing {saved.title}
            </Link>
            .
          </p>
        )}
        <Form
          action={createFreeWishlist.bind(
            null,
            token(),
            randomBytes(18).toString("hex"),
          )}
          label="Create my free wishlist"
        >
          <WishlistDetailsFields />
          <p className="subtle">
            Next, add up to 30 gifts with photos, prices and store links. Your
            page stays available for 30 days from creation. Guests can browse
            gift ideas, with no reservations or purchase tracking.
          </p>
        </Form>
        <p className="subtle">
          Your wishlist is visible to anyone with its public link. Use a first
          name or nickname and avoid addresses or other private details.
        </p>
        <p>
          Planning a celebration too?{" "}
          <Link href="/new">
            Create an invitation with RSVP and optional gift reservations
          </Link>
          .
        </p>
      </div>
    </div>
  );
}

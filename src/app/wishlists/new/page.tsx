import { eventsEnabled } from "@/domain/launch";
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
import { pageMetadata } from "@/server/seo";
export function generateMetadata() {
  return pageMetadata({
    title: "Create a free wishlist | Wishfully",
    description:
      "Name your wishlist, then add gift ideas and optional cash gifts. Free for up to 30 gifts and 30 days. No account needed.",
    path: "/wishlists/new",
  });
}
export default async function NewFreeWishlist() {
  const previous = await lastFreeWishlist();
  const saved = previous ? await ownedFreeWishlist(previous) : null;
  return (
    <div className="onboarding-layout free-wishlist-create">
      <CelebrationPanel>
        <div className="page-heading">
          <p className="eyebrow">FREE WISHLIST. NO ACCOUNT NEEDED.</p>
          <h1>
            Share the gifts
            <br />
            you’d love.
          </h1>
          <p>
            Add gift ideas, store links or cash gifts with payment QR codes,
            then share your wishlist by link or QR code. For Christmas,
            birthdays or any occasion.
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
          <h2>Name your wishlist.</h2>
          <p>
            Next, add your gifts. Your wishlist link is ready as soon as you
            create it.
          </p>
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
            Free for up to 30 gifts. Your 30 days start when you create this
            wishlist, even if you add gifts later.
          </p>
        </Form>
        <p className="subtle">
          Anyone with your public wishlist link can view and forward it. Save
          the separate private editing link to make changes later.
        </p>
        <p className="subtle">
          Need a hand?{" "}
          <Link href="/guides/christmas-wishlist">
            See how to make a Christmas wishlist
          </Link>
          .
        </p>
        {eventsEnabled && (
          <p>
            Need invitations and guest replies?{" "}
            <Link href="/new">
              Create an event invitation with an optional wishlist
            </Link>
            .
          </p>
        )}
      </div>
    </div>
  );
}

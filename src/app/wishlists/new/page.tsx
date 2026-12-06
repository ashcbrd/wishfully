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
      "Make a wishlist with up to 30 gift ideas and cash gifts. It’s free, with no account needed. Your list expires 30 days after you create it.",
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
            Let’s make
            <br />
            your wishlist.
          </h1>
          <p>
            Start with a name and a note if you’d like. You can add gift ideas
            and cash gifts on the next page.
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
          <p>Make it yours. You can change the name and message later.</p>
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
            Your free wishlist holds up to 30 gifts. It expires 30 days after
            you create it, even if you add gifts later.
          </p>
        </Form>
        <p className="subtle">
          You’ll get a public link to share and a private link for editing.
          Anyone with the public link can view and forward your list. Keep the
          editing link to yourself.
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

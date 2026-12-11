import { navigationProfile } from "@/domain/profile";
import { WishlistReturnLink } from "@/components/free-wishlist/return-link";
import { readFreeWishlist } from "@/server/free-wishlists";
import { anonymousGiftLimit, accountGiftLimit } from "@/domain/free-wishlist";
import { ActionError } from "@/server/result";
import { eventsEnabled } from "@/domain/launch";
import Image from "next/image";
import { brandArtwork } from "@/components/brand-artwork";
import { randomBytes } from "node:crypto";
import Link from "next/link";
import { token } from "@/server/credentials";
import { lastFreeWishlist } from "@/server/free-wishlist-browser";
import { editableWishlist, wishlistAccount } from "@/server/free-wishlists";
import { WishlistDetailsFields } from "@/components/free-wishlist/details-fields";
import { Form } from "@/app/forms";
import { createFreeWishlist } from "../actions";
import { pageMetadata } from "@/server/seo";
import { Icon } from "@/components/icons/icon";
export function generateMetadata() {
  return pageMetadata({
    title: "Create a free wishlist | Wishfully",
    description: `Make a wishlist with ${anonymousGiftLimit} items without an account or ${accountGiftLimit} with a free account. Share gift ideas and cash gifts for 30 days.`,
    path: "/wishlists/new",
  });
}
export default async function NewFreeWishlist({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  const from = (await searchParams).from;
  const source = typeof from === "string" ? await readFreeWishlist(from) : null;
  let user;
  try {
    user = await wishlistAccount();
  } catch (error) {
    if (!(error instanceof ActionError)) throw error;
    return (
      <p role="alert">
        {error.message} <Link href="/account">Open account settings</Link>
      </p>
    );
  }
  const previous = await lastFreeWishlist();
  const saved = previous
    ? (await editableWishlist({ token: previous }))?.wishlist
    : null;
  return (
    <div className="free-wishlist-create">
      <div className="wishlist-create-intro">
        <WishlistReturnLink slug={source?.slug} />
        <div className="page-heading">
          <p className="eyebrow">
            {user ? "YOUR FREE ACCOUNT" : "FREE WISHLIST. NO ACCOUNT NEEDED."}
          </p>
          <h1>Name your wishlist.</h1>
          <p>What would you love? Start a list, then add your gifts.</p>
        </div>
        <ol className="wishlist-setup" aria-label="Creating your wishlist">
          <li aria-current="step">
            <span aria-hidden="true">01</span> Name
          </li>
          <li>
            <span aria-hidden="true">02</span> Add gifts
          </li>
          <li>
            <span aria-hidden="true">03</span> Share
          </li>
        </ol>
        <Image
          className="wishlist-create-art"
          src={brandArtwork.envelope}
          width={320}
          height={320}
          sizes="(max-width: 800px) 0px, 240px"
          alt=""
          aria-hidden="true"
        />
      </div>
      <div className="creation-form">
        {saved && (
          <div className="saved-wishlist">
            <div>
              <p>Saved in this browser</p>
              <strong>{saved.title}</strong>
            </div>
            <Link
              href={"/wishlists/open#" + previous}
              aria-label={`Continue editing ${saved.title}`}
            >
              Continue editing <Icon name="arrow" />
            </Link>
          </div>
        )}
        <Form
          action={createFreeWishlist.bind(
            null,
            token(),
            randomBytes(18).toString("hex"),
          )}
          label="Continue to gifts"
          draft={{
            key: "wishfully:new-wishlist",
            fields: ["title", "message", "display_name"],
          }}
          navigateOnSuccess
        >
          <input type="hidden" name="source_slug" value={source?.slug ?? ""} />
          <WishlistDetailsFields
            value={{
              title: "",
              message: "",
              display_name:
                user &&
                (user.user_metadata.given_name ||
                  user.user_metadata.full_name ||
                  user.user_metadata.name)
                  ? navigationProfile(user.user_metadata).firstName
                  : "",
            }}
          />
          <p className="subtle wishlist-form-note">
            {user
              ? `Up to ${accountGiftLimit} gifts with your free account.`
              : `Free for up to ${anonymousGiftLimit} gifts. No account needed.`}{" "}
            Expires 30 days after creation. Private until you publish.
          </p>
        </Form>
        <p className="subtle">
          {user
            ? "Your list will be saved to your account."
            : `Want more room later? A free account allows ${accountGiftLimit} gifts and access on other devices.`}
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

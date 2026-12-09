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
export default async function NewFreeWishlist() {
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
        <div className="page-heading">
          <p className="eyebrow">
            {user
              ? "SAVED TO YOUR FREE ACCOUNT"
              : "FREE WISHLIST. NO ACCOUNT NEEDED."}
          </p>
          <h1>
            Let’s make
            <br />
            your wishlist.
          </h1>
          <p>
            Start with a name and a note if you’d like. You can add gift ideas
            and cash gifts on the next page.
          </p>
        </div>
        <ol className="wishlist-setup" aria-label="Creating your wishlist">
          <li aria-current="step">
            <span aria-hidden="true">01</span> Name your list
          </li>
          <li>
            <span aria-hidden="true">02</span> Add your gifts
          </li>
          <li>
            <span aria-hidden="true">03</span> Publish and share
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
        <div className="form-heading">
          <p className="eyebrow">YOUR LIST</p>
          <h2>Start with a name.</h2>
          <p>Make it yours. You can change the name and message later.</p>
        </div>
        {saved && (
          <div className="saved-wishlist">
            <div>
              <p>Saved in this browser</p>
              <strong>{saved.title}</strong>
            </div>
            <Link
              href={"/wishlists/edit/" + previous}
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
          label="Create my wishlist draft"
          draft={{
            key: "wishfully:new-wishlist",
            fields: ["title", "message"],
          }}
          navigateOnSuccess
        >
          <WishlistDetailsFields />
          <p className="subtle wishlist-form-note">
            {user
              ? `Your free account includes up to ${accountGiftLimit} items per wishlist.`
              : `Add up to ${anonymousGiftLimit} items without an account, or ${accountGiftLimit} with a free account.`}{" "}
            Cash gifts count as one item. Your list expires 30 days after
            creation, even if you add gifts or save it to an account later.
          </p>
        </Form>
        <p className="subtle">
          {user
            ? "Your draft is saved to your account. Add your gifts, then publish to get your sharing link."
            : "Your draft stays private until you publish. Keep your private editing link so you can come back."}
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

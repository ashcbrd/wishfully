import { anonymousGiftLimit, accountGiftLimit } from "@/domain/free-wishlist";
import { ActionError } from "@/server/result";
import { eventsEnabled } from "@/domain/launch";
import Image from "next/image";
import { randomBytes } from "node:crypto";
import Link from "next/link";
import { token } from "@/server/credentials";
import { lastFreeWishlist } from "@/server/free-wishlist-browser";
import { editableWishlist, wishlistAccount } from "@/server/free-wishlists";
import { WishlistDetailsFields } from "@/components/free-wishlist/details-fields";
import { Form } from "@/app/forms";
import { createFreeWishlist } from "../actions";
import { pageMetadata } from "@/server/seo";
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
            <span aria-hidden="true">03</span> Share your link
          </li>
        </ol>
        <Image
          className="wishlist-create-art"
          src="/artwork/envelope.webp"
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
            ? "This wishlist will be saved to your account. You’ll get a public link to share."
            : "You’ll get a public link to share and a private link for editing. Keep the editing link to yourself."}{" "}
          Anyone with the public link can view and forward your list.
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

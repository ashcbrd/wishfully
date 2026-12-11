"use client";
import Link from "next/link";
import { Icon } from "@/components/icons/icon";
import { useNavigationDisclosure } from "@/components/use-navigation-disclosure";
import { DeleteWishlist } from "./delete-wishlist";
import styles from "./row-menu.module.css";

export function WishlistRowMenu({
  id: wishlistId,
  title,
  slug,
}: {
  id: string;
  title: string;
  slug: string | null;
}) {
  const { open, setOpen, root, button, id, onKeyDown, onBlur } =
    useNavigationDisclosure();
  return (
    <div
      ref={root}
      className={styles.root}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
    >
      <button
        ref={button}
        type="button"
        className={styles.trigger}
        aria-label={`Options for ${title}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <Icon name="more" />
      </button>
      <div
        id={id}
        className={styles.panel}
        hidden={!open}
        onClick={() => setOpen(false)}
      >
        <Link href={`/wishlists/mine/${wishlistId}`}>Edit wishlist</Link>
        {slug && <Link href={`/wishlists/${slug}`}>View wishlist</Link>}
        <DeleteWishlist
          access={{ id: wishlistId }}
          title={title}
          label="Delete wishlist"
          returnFocusRef={button}
        />
      </div>
    </div>
  );
}

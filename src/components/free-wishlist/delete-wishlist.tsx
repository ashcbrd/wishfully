import type { RefObject } from "react";
import { Form } from "@/app/forms";
import { deleteFreeWishlist } from "@/app/wishlists/actions";
import type { WishlistAccess } from "@/domain/free-wishlist";
import { WishlistActionDialog } from "./action-dialog";

export function DeleteWishlist({
  access,
  title,
  label = "Delete wishlist",
  iconOnly = false,
  returnFocusRef,
}: {
  access: WishlistAccess;
  title: string;
  label?: string;
  iconOnly?: boolean;
  returnFocusRef?: RefObject<HTMLButtonElement | null>;
}) {
  return (
    <WishlistActionDialog
      label={iconOnly ? `Delete ${title}` : label}
      title="Delete this wishlist?"
      danger
      returnFocusRef={returnFocusRef}
      icon={iconOnly ? "trash" : undefined}
      tooltip="Delete wishlist"
    >
      <p>
        This permanently removes <strong>{title}</strong>, its gifts and its
        shared link.
      </p>
      <Form
        action={deleteFreeWishlist.bind(null, access)}
        label="Delete wishlist permanently"
        variant="danger"
        navigateOnSuccess
      >
        <label>
          Type DELETE to confirm
          <input name="confirm" autoComplete="off" required />
        </label>
      </Form>
    </WishlistActionDialog>
  );
}

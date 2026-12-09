import { Form } from "@/app/forms";
import { saveWishlistToAccount } from "@/app/wishlists/account-actions";
import { accountGiftLimit, type WishlistAccess } from "@/domain/free-wishlist";

export function WishlistAccountPrompt({ access }: { access: WishlistAccess }) {
  if (!("token" in access)) return null;
  return (
    <div className="wishlist-account-prompt">
      <h3>More wishes? Keep them in a free account.</h3>
      <p>
        Add up to {accountGiftLimit} items and find your list again on any
        device. Your gifts, sharing link and QR code stay the same.
      </p>
      <Form
        action={saveWishlistToAccount.bind(null, access.token)}
        label="Save to a free account"
      />
      <p className="subtle">
        Already have an account? Choose the Google account with the email you
        used for Wishfully.
      </p>
    </div>
  );
}

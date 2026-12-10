import { Form } from "@/app/forms";
import { saveWishlistToAccount } from "@/app/wishlists/account-actions";
import { accountGiftLimit, type WishlistAccess } from "@/domain/free-wishlist";

export function WishlistAccountPrompt({ access }: { access: WishlistAccess }) {
  if (!("token" in access)) return null;
  return (
    <div className="wishlist-account-prompt">
      <h3>More designs. More room for wishes.</h3>
      <p>
        Unlock every wishlist and Story design, add up to {accountGiftLimit}{" "}
        items, choose a custom link and find your list on any device. Your
        gifts, existing sharing link and QR code keep working.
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

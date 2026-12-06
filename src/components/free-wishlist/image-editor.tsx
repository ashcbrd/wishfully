import { Form } from "@/app/forms";
import {
  uploadFreeGiftImage,
  removeFreeGiftImage,
} from "@/app/wishlists/actions";
import { FileField } from "@/components/controls/file";

export function PaymentVisibility() {
  return (
    <label className="checkbox">
      <input
        type="checkbox"
        name="visibility"
        data-field-label="Permission to share payment details"
        required
      />
      I understand these payment details and QR codes are visible to anyone with
      my wishlist link.
    </label>
  );
}

export function WishlistImageEditor({
  credential,
  revision,
  gift,
  image,
  method = null,
}: {
  credential: string;
  revision: number;
  gift: string;
  image: string | null;
  method?: string | null;
}) {
  const label = method
    ? "Payment QR (JPEG, PNG or WebP, up to 5 MB)"
    : "Gift photo (JPEG, PNG or WebP, up to 5 MB)";
  return (
    <details>
      <summary>
        {method
          ? image
            ? "Change payment QR"
            : "Add a payment QR"
          : image
            ? "Change gift photo"
            : "Add a gift photo"}
      </summary>
      <Form
        action={uploadFreeGiftImage.bind(
          null,
          credential,
          revision,
          gift,
          method,
        )}
        label={method ? "Save payment QR" : "Save gift photo"}
      >
        <div className="wf-field">
          {label}
          <FileField
            name="image"
            accept="image/jpeg,image/png,image/webp"
            required
            label={label}
          />
        </div>
        {method && (
          <>
            <p className="subtle">
              Use the original receiving QR from your wallet or bank. Keep the
              full code and its border. Check the recipient and amount in your
              payment app before sharing. Never upload a login or approval QR.
            </p>
            <PaymentVisibility />
          </>
        )}
      </Form>
      {image && (
        <Form
          action={removeFreeGiftImage.bind(
            null,
            credential,
            revision,
            gift,
            method,
          )}
          label={method ? "Remove payment QR" : "Remove photo"}
        />
      )}
    </details>
  );
}

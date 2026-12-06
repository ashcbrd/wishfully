import type { WishlistAccess } from "@/domain/free-wishlist";
import { randomUUID } from "node:crypto";
import { Form } from "@/app/forms";
import { savePaymentMethod } from "@/app/wishlists/actions";
import type { FreeGift, PaymentMethod } from "@/domain/free-wishlist";
import { WishlistImageEditor, PaymentVisibility } from "./image-editor";

function PaymentFields({ value }: { value?: PaymentMethod }) {
  return (
    <>
      <label>
        Wallet, bank or payment method
        <input
          name="provider"
          required
          maxLength={60}
          placeholder="For example, GCash, Maya or your bank"
          defaultValue={value?.provider}
        />
      </label>
      <label>
        Recipient name
        <input
          name="recipient"
          required
          maxLength={100}
          autoComplete="off"
          placeholder="Name shown in the payment app"
          defaultValue={value?.recipient}
        />
      </label>
      <label>
        Account or mobile number (optional)
        <input
          name="account"
          maxLength={100}
          autoComplete="off"
          placeholder="Only details needed to receive a gift"
          defaultValue={value?.account}
        />
      </label>
      <p className="subtle">
        Only add details someone needs to send you a gift. Never share a
        password, PIN, one-time password (OTP) or card security code. You can
        upload a payment QR after saving.
      </p>
      <PaymentVisibility />
    </>
  );
}

export function PaymentMethodEditor({
  access,
  revision,
  item,
}: {
  access: WishlistAccess;
  revision: number;
  item: FreeGift;
}) {
  return (
    <div className="payment-method-editor">
      <h4>
        Ways to send a cash gift{" "}
        <span className="subtle">{item.payment_methods.length} / 3</span>
      </h4>
      {item.payment_methods.map((method) => (
        <div className="payment-method" key={method.id}>
          <div className="payment-method-heading">
            <strong>{method.provider}</strong>
            <span>{method.recipient}</span>
          </div>
          {method.account && (
            <p className="payment-account">{method.account}</p>
          )}
          {method.image_id && (
            <img
              className="payment-qr"
              src={"/api/wishlist-image/" + method.image_id}
              alt={method.provider + " receiving QR for " + method.recipient}
              width={220}
              height={220}
            />
          )}
          {!method.account && !method.image_id && (
            <p className="subtle">
              Add a payment QR or account number so people can use this method.
            </p>
          )}
          <details>
            <summary>Edit payment details</summary>
            <Form
              action={savePaymentMethod.bind(
                null,
                access,
                revision,
                item.id,
                method.id,
                false,
              )}
              label="Save payment details"
            >
              <PaymentFields value={method} />
            </Form>
          </details>
          <WishlistImageEditor
            access={access}
            revision={revision}
            gift={item.id}
            image={method.image_id}
            method={method.id}
          />
          <details>
            <summary>Remove payment method</summary>
            <p>This also removes its QR from your shared wishlist.</p>
            <Form
              action={savePaymentMethod.bind(
                null,
                access,
                revision,
                item.id,
                method.id,
                true,
              )}
              label="Remove payment method"
            />
          </details>
        </div>
      ))}
      {item.payment_methods.length < 3 && (
        <details open={item.payment_methods.length === 0}>
          <summary>Add a payment method</summary>
          <Form
            action={savePaymentMethod.bind(
              null,
              access,
              revision,
              item.id,
              randomUUID(),
              false,
            )}
            label="Add payment method"
          >
            <PaymentFields />
          </Form>
        </details>
      )}
    </div>
  );
}

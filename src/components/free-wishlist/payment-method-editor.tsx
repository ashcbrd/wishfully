import type { WishlistAccess } from "@/domain/free-wishlist";
import { randomUUID } from "node:crypto";
import { Form } from "@/app/forms";
import { savePaymentMethod } from "@/app/wishlists/actions";
import type { FreeGift, PaymentMethod } from "@/domain/free-wishlist";
import { WishlistImageEditor, PaymentVisibility } from "./image-editor";
import { TextField } from "@/components/controls/text-field";
import { textLimits } from "@/domain/text-limits";
import { WishlistActionDialog } from "./action-dialog";
import { WishlistImage } from "./wishlist-image";

function PaymentFields({ value }: { value?: PaymentMethod }) {
  return (
    <>
      <TextField
        label="Wallet, bank or payment method"
        name="provider"
        required
        maxLength={textLimits.paymentProvider}
        placeholder="For example, GCash, Maya or your bank"
        defaultValue={value?.provider}
      />
      <TextField
        label="Recipient name"
        name="recipient"
        required
        maxLength={textLimits.paymentRecipient}
        autoComplete="off"
        placeholder="Name shown in the payment app"
        defaultValue={value?.recipient}
      />
      <TextField
        label="Account or mobile number (optional)"
        name="account"
        maxLength={textLimits.paymentAccount}
        autoComplete="off"
        placeholder="Only details needed to receive a gift"
        defaultValue={value?.account}
      />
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
      <h4 id={`payment-${item.id}`} tabIndex={-1}>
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
            <WishlistImage
              className="payment-qr"
              mediaId={method.image_id}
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
          <WishlistActionDialog
            label="Edit payment details"
            title={`Edit ${method.provider}`}
          >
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
          </WishlistActionDialog>
          <WishlistImageEditor
            access={access}
            revision={revision}
            gift={item.id}
            image={method.image_id}
            method={method.id}
          />
          <WishlistActionDialog
            label="Remove payment method"
            title={`Remove ${method.provider}?`}
            danger
          >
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
              variant="danger"
            />
          </WishlistActionDialog>
        </div>
      ))}
      {item.payment_methods.length < 3 && (
        <section>
          <h4>Add a payment method</h4>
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
        </section>
      )}
    </div>
  );
}

import type { WishlistAccess } from "@/domain/free-wishlist";
import { randomUUID } from "node:crypto";
import { Form } from "@/app/forms";
import { savePaymentMethod } from "@/app/wishlists/actions";
import type { FreeGift } from "@/domain/free-wishlist";
import { WishlistImageEditor } from "./image-editor";
import { PaymentFields } from "./payment-fields";
import { WishlistActionDialog } from "./action-dialog";
import { WishlistImage } from "./wishlist-image";

export function PaymentMethodEditor({
  access,
  canUploadPaymentQr,
  revision,
  item,
}: {
  access: WishlistAccess;
  canUploadPaymentQr: boolean;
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
          <div className="wishlist-row-actions">
            <WishlistActionDialog
              label="Edit payment details"
              title={`Edit ${method.provider}`}
              icon="edit"
              closeOnSuccess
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
                <PaymentFields access={access} value={method} />
              </Form>
            </WishlistActionDialog>
            <WishlistActionDialog
              label="Remove payment method"
              title={`Remove ${method.provider}?`}
              icon="trash"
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
          <WishlistImageEditor
            canUploadPaymentQr={canUploadPaymentQr}
            access={access}
            revision={revision}
            gift={item.id}
            image={method.image_id}
            method={method.id}
          />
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
            <PaymentFields
              includeQr
              access={access}
              canUploadPaymentQr={canUploadPaymentQr}
            />
          </Form>
        </section>
      )}
    </div>
  );
}

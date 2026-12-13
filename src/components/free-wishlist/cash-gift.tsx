"use client";
import { useState } from "react";
import type { PaymentMethod } from "@/domain/free-wishlist";
import { Icon } from "@/components/icons/icon";
import { WishlistImage } from "./wishlist-image";
import styles from "./cash-gift.module.css";

type ReceivingDetails = Pick<
  PaymentMethod,
  "provider" | "recipient" | "account"
> & {
  qr: { image: string; download: string; mediaId?: string } | null;
};

/** The sample and live wishlist share the same controls and layout. */
export function PaymentDetails({
  method,
  sample = false,
  preview = false,
}: {
  method: ReceivingDetails;
  sample?: boolean;
  preview?: boolean;
}) {
  const [status, setStatus] = useState("");
  return (
    <details className={`payment-method ${styles.method}`}>
      <summary>
        <span>
          <Icon
            name={
              method.qr
                ? "qr"
                : /bank/i.test(method.provider)
                  ? "bank"
                  : "wallet"
            }
          />{" "}
          {method.provider}
        </span>
      </summary>
      <div className={styles.content}>
        {method.qr && (
          <div className={styles.qr}>
            {method.qr.mediaId ? (
              <WishlistImage
                mediaId={method.qr.mediaId}
                className="payment-qr"
                alt={method.provider + " receiving QR for " + method.recipient}
                width={280}
                height={280}
                loading="lazy"
              />
            ) : (
              <img
                className="payment-qr"
                src={method.qr.image}
                alt={
                  sample
                    ? "Sample QR code labelled not for payments"
                    : method.provider + " receiving QR for " + method.recipient
                }
                width={280}
                height={280}
                loading="lazy"
              />
            )}
          </div>
        )}
        <div className={styles.information}>
          <p>
            Recipient: <strong>{method.recipient}</strong>
          </p>
          {sample && (
            <p className="subtle">Sample only. No real payment details.</p>
          )}
          {method.account && (
            <p className="payment-account">{method.account}</p>
          )}
          <div className={styles.actions}>
            {method.qr && !preview && (
              <a
                className={`button-link ${styles.action} ${styles.primary}`}
                href={method.qr.download}
                download={
                  sample ? "wishfully-sample-not-payment.png" : "payment-qr.png"
                }
              >
                <Icon name="download" />{" "}
                {sample ? "Download sample QR" : "Download payment QR"}
              </a>
            )}
            {method.account && (
              <button
                type="button"
                className={`secondary ${styles.action}`}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(method.account);
                    setStatus(
                      sample
                        ? "Sample details copied. These cannot receive money."
                        : "Account details copied.",
                    );
                  } catch {
                    setStatus(
                      "Copy is unavailable. Select and copy the account details above.",
                    );
                  }
                }}
              >
                <Icon name="copy" />{" "}
                {sample ? "Copy sample details" : "Copy account details"}
              </button>
            )}
          </div>
          {status && (
            <p className="subtle" role="status">
              {status}
            </p>
          )}
          <p className="subtle">
            {sample
              ? "Try the download or copy buttons. This example QR contains a sample message and cannot send or receive money."
              : "Use a compatible wallet or banking app to scan this payment QR or enter the account details. Check the recipient and amount before sending. Wishfully does not verify recipients or confirm transfers."}
          </p>
        </div>
      </div>
    </details>
  );
}

export function CashGift({
  methods,
  preview = false,
}: {
  methods: PaymentMethod[];
  preview?: boolean;
}) {
  const ready = methods.filter((method) => method.image_id || method.account);
  return (
    <div className="cash-gift-methods">
      <p className="cash-gift-caption">Any amount is appreciated.</p>
      {ready.length ? (
        ready.map((method) => (
          <PaymentDetails
            key={method.id}
            preview={preview}
            method={{
              ...method,
              qr: method.image_id
                ? {
                    mediaId: method.image_id,
                    image: "/api/wishlist-image/" + method.image_id,
                    download:
                      "/api/wishlist-image/" + method.image_id + "?download=1",
                  }
                : null,
            }}
          />
        ))
      ) : (
        <p className="subtle">
          The wishlist owner has not added receiving details yet.
        </p>
      )}
    </div>
  );
}

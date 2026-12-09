"use client";
import { useState } from "react";
import type { PaymentMethod } from "@/domain/free-wishlist";
import { Icon } from "@/components/icons/icon";
import { WishlistImage } from "./wishlist-image";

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
    <details className="payment-method">
      <summary>{method.provider}</summary>
      <p>
        Recipient: <strong>{method.recipient}</strong>
      </p>
      {sample && (
        <p className="subtle">Sample only. No real payment details.</p>
      )}
      {method.qr && (
        <>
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
          {!preview && (
            <a
              className={sample ? "button-link button small" : "button-link"}
              href={method.qr.download}
              download={
                sample ? "wishfully-sample-not-payment.png" : "payment-qr.png"
              }
            >
              <Icon name="download" />{" "}
              {sample ? "Download sample QR" : "Download payment QR"}
            </a>
          )}
        </>
      )}
      {method.account && (
        <>
          <p className="payment-account">{method.account}</p>
          <button
            type="button"
            className={sample ? "secondary button small outline" : "secondary"}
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
          {status && (
            <p className="subtle" role="status">
              {status}
            </p>
          )}
        </>
      )}
      <p className="subtle">
        {sample
          ? "Try the download or copy buttons. This example QR contains a sample message and cannot send or receive money."
          : "Use a compatible wallet or banking app to scan this payment QR or enter the account details. Check the recipient and amount before sending. Wishfully does not verify recipients or confirm transfers."}
      </p>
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

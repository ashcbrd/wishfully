"use client";
import { useState } from "react";
import type { PaymentMethod } from "@/domain/free-wishlist";
import { Icon } from "@/components/icons/icon";

function PaymentDetails({ method }: { method: PaymentMethod }) {
  const [status, setStatus] = useState("");
  return (
    <details className="payment-method">
      <summary>{method.provider}</summary>
      <p>
        Recipient: <strong>{method.recipient}</strong>
      </p>
      {method.image_id && (
        <>
          <img
            className="payment-qr"
            src={"/api/wishlist-image/" + method.image_id}
            alt={method.provider + " receiving QR for " + method.recipient}
            width={280}
            height={280}
            loading="lazy"
          />
          <a
            className="button-link"
            href={"/api/wishlist-image/" + method.image_id + "?download=1"}
            download="payment-qr.png"
          >
            <Icon name="download" /> Save payment QR
          </a>
        </>
      )}
      {method.account && (
        <>
          <p className="payment-account">{method.account}</p>
          <button
            type="button"
            className="secondary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(method.account);
                setStatus("Account details copied.");
              } catch {
                setStatus(
                  "Copy is unavailable. Select and copy the account details above.",
                );
              }
            }}
          >
            <Icon name="copy" /> Copy account details
          </button>
          {status && (
            <p className="subtle" role="status">
              {status}
            </p>
          )}
        </>
      )}
      <p className="subtle">
        Open your wallet or banking app. Check the recipient and amount before
        sending. Wishfully does not verify these details or confirm transfers.
      </p>
    </details>
  );
}

export function CashGift({ methods }: { methods: PaymentMethod[] }) {
  const ready = methods.filter((method) => method.image_id || method.account);
  return (
    <div className="cash-gift-methods">
      <p className="cash-gift-caption">Any amount is appreciated.</p>
      {ready.length ? (
        ready.map((method) => (
          <PaymentDetails key={method.id} method={method} />
        ))
      ) : (
        <p className="subtle">Payment details have not been added yet.</p>
      )}
    </div>
  );
}

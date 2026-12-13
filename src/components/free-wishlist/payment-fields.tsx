"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PaymentMethod, WishlistAccess } from "@/domain/free-wishlist";
import { TextField } from "@/components/controls/text-field";
import { FileField } from "@/components/controls/file";
import { textLimits } from "@/domain/text-limits";
import { PaymentQrGate } from "./payment-qr-gate";
import { PaymentVisibility } from "./image-editor";

export function PaymentFields({
  value,
  access,
  canUploadPaymentQr = false,
  optional = false,
  includeQr = false,
}: {
  value?: PaymentMethod;
  access: WishlistAccess;
  canUploadPaymentQr?: boolean;
  optional?: boolean;
  includeQr?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [started, setStarted] = useState(!optional);
  const check = useCallback(() => {
    const fields = root.current?.querySelectorAll<HTMLInputElement>("input");
    setStarted(
      !optional ||
        Array.from(fields ?? []).some((field) =>
          field.type === "file"
            ? Boolean(field.files?.length)
            : field.type !== "checkbox" && Boolean(field.value.trim()),
        ),
    );
  }, [optional]);
  useEffect(() => {
    const form = root.current?.closest("form");
    let frame = 0;
    const reset = () => {
      frame = requestAnimationFrame(check);
    };
    form?.addEventListener("wishfully:restore", check);
    form?.addEventListener("reset", reset);
    return () => {
      cancelAnimationFrame(frame);
      form?.removeEventListener("wishfully:restore", check);
      form?.removeEventListener("reset", reset);
    };
  }, [check]);
  return (
    <div ref={root} onInput={check} className="wishlist-payment-fields">
      {optional && (
        <p className="subtle">
          Add a bank or wallet now, or leave these fields blank to set it up
          later.
        </p>
      )}
      <TextField
        label="Wallet, bank or payment method"
        name="provider"
        required={started}
        maxLength={textLimits.paymentProvider}
        placeholder="For example, GCash, Maya or your bank"
        defaultValue={value?.provider}
      />
      <TextField
        label="Recipient name"
        name="recipient"
        required={started}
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
        placeholder="Not needed if you upload a receiving QR"
        defaultValue={value?.account}
      />
      {includeQr && (
        <div className="wishlist-photo-field">
          <h4>
            Payment QR <span className="field-optional">(optional)</span>
          </h4>
          {canUploadPaymentQr ? (
            <FileField
              name="payment_qr"
              label="Upload payment QR"
              accept="image/jpeg,image/png,image/webp"
              onReadyChange={check}
            />
          ) : (
            <PaymentQrGate access={access} />
          )}
          <p className="subtle">
            Use your wallet or bank’s receiving QR, up to 5 MB. Keep the full
            code and border. Never upload a login or approval QR.
          </p>
        </div>
      )}
      <p className="subtle">
        Only share details needed to receive a gift. Never add passwords, PINs
        or one-time codes.
      </p>
      <PaymentVisibility disabled={!started} />
    </div>
  );
}

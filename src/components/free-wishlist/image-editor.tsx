"use client";

import { useState } from "react";
import type { WishlistAccess } from "@/domain/free-wishlist";
import { Form } from "@/app/forms";
import {
  uploadFreeGiftImage,
  removeFreeGiftImage,
} from "@/app/wishlists/actions";
import { PaymentQrGate } from "./payment-qr-gate";
import { FileField } from "@/components/controls/file";

export function PaymentVisibility({
  disabled = false,
}: {
  disabled?: boolean;
}) {
  return (
    <label className="checkbox" hidden={disabled}>
      <input
        type="checkbox"
        name="visibility"
        data-field-label="Permission to share payment details"
        required={!disabled}
        disabled={disabled}
      />
      I understand these payment details and QR codes are visible to anyone with
      my wishlist link.
    </label>
  );
}

export function WishlistImageEditor({
  access,
  revision,
  gift,
  image,
  method = null,
  canUploadPaymentQr = false,
}: {
  access: WishlistAccess;
  revision: number;
  gift: string;
  image: string | null;
  method?: string | null;
  canUploadPaymentQr?: boolean;
}) {
  const [photoReady, setPhotoReady] = useState(false);
  const label = method
    ? "Payment QR (JPEG, PNG or WebP, up to 5 MB)"
    : "Gift photo (JPEG, PNG or WebP, up to 20 MB)";
  return (
    <section className="wishlist-photo-field">
      <h4>
        {method
          ? image
            ? "Change payment QR"
            : "Add a payment QR"
          : image
            ? "Change gift photo"
            : "Add a gift photo"}
      </h4>
      {method && !canUploadPaymentQr ? (
        <PaymentQrGate access={access} />
      ) : (
        <Form
          action={uploadFreeGiftImage.bind(
            null,
            access,
            revision,
            gift,
            method,
          )}
          label={method ? "Save payment QR" : "Save gift photo"}
          disabled={!method && !photoReady}
        >
          <div className="wf-field">
            {label}
            <FileField
              name="image"
              accept="image/jpeg,image/png,image/webp"
              required
              label={label}
              compressPhoto={!method}
              onReadyChange={setPhotoReady}
            />
          </div>
          {!method && (
            <p className="subtle">
              Choose a square crop, then preview it before saving. We resize it
              to use less data. Your original stays on your device.
            </p>
          )}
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
      )}
      {image && (
        <Form
          action={removeFreeGiftImage.bind(
            null,
            access,
            revision,
            gift,
            method,
          )}
          label={method ? "Remove payment QR" : "Remove photo"}
          variant="danger"
        />
      )}
    </section>
  );
}

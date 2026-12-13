"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { WishlistAccess } from "@/domain/free-wishlist";
import { unlockWishlistPaymentQr } from "@/app/wishlists/account-actions";

export function PaymentQrGate({ access }: { access: WishlistAccess }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <div className="wishlist-payment-qr-gate">
      <p>
        Sign in with Google to add a bank or wallet QR code. Your saved gifts
        and wishlist link will stay the same.
      </p>
      <p className="subtle">Save any gift changes before signing in.</p>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError("");
            try {
              const result = await unlockWishlistPaymentQr(access);
              if (result.link) router.push(result.link);
              else setError(result.error ?? "Please try again.");
            } catch {
              setError("We couldn’t start sign-in. Please try again.");
            }
          })
        }
      >
        {pending ? "Please wait…" : "Sign in to add a payment QR"}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

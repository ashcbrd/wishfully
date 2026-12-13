import "server-only";
import { paymentMethodInput } from "@/domain/free-wishlist";
import { paymentValidationMessage } from "@/domain/wishlist-feedback";
import { encodeImage } from "./images";
import { requirePaymentQrAccount } from "./wishlist-payment-access";
import { limit } from "./service";

/** Validate consent and decode a QR before making any persistent changes. */
export async function prepareWishlistPayment(form: FormData, optional = false) {
  const upload = form.get("payment_qr");
  const hasQr = upload instanceof File && upload.size > 0;
  if (hasQr) await requirePaymentQrAccount();
  const hasDetails = ["provider", "recipient", "account"].some((name) =>
    String(form.get(name) ?? "").trim(),
  );
  if (optional && !hasQr && !hasDetails) return { payment: null, qr: null };
  const parsed = paymentMethodInput.safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return { error: paymentValidationMessage(parsed.error.issues[0]?.path[0]) };
  let qr: Buffer | null = null;
  if (hasQr) {
    await limit("free-wishlist-upload", 20);
    const encoded = await encodeImage(upload, {
      position: "centre",
      fit: "inside",
      maxBytes: 524288,
      paymentQr: true,
    });
    if (encoded.error) return { error: encoded.error };
    qr = encoded.bytes;
  }
  return { payment: parsed.data, qr };
}

/** Shared by forms and server schemas; matches their trimmed string limits. */
export const textLimits = {
  displayName: 40,
  wishlistTitle: 120,
  wishlistMessage: 1000,
  giftName: 150,
  giftVariant: 200,
  giftDescription: 1000,
  giftNotes: 500,
  productLink: 2000,
  paymentProvider: 60,
  paymentRecipient: 100,
  paymentAccount: 100,
  report: 2000,
} as const;

export function textLength(value: string) {
  // Match Zod's string checks and PostgreSQL char_length, including emoji.
  return Array.from(value.trim()).length;
}

export function textLengthError(
  value: string,
  maximum: number,
  required = false,
) {
  const length = textLength(value);
  if (required && length === 0) return "cannot be blank.";
  return length > maximum
    ? `must be ${maximum.toLocaleString("en-US")} characters or fewer.`
    : "";
}

import { textLimits } from "./text-limits";

export function wishlistValidationMessage(field: unknown) {
  if (field === "display_name")
    return `Use a display name of ${textLimits.displayName} characters or fewer.`;
  return field === "message"
    ? `Shorten your message to ${textLimits.wishlistMessage.toLocaleString("en-US")} characters or fewer.`
    : `Enter a wishlist name between 1 and ${textLimits.wishlistTitle.toLocaleString("en-US")} characters.`;
}

export function giftValidationMessage(field: unknown) {
  switch (field) {
    case "name":
      return `Enter a gift name between 1 and ${textLimits.giftName.toLocaleString("en-US")} characters.`;
    case "price":
      return "Enter an amount from ₱0 to ₱10,000,000, using numbers and up to two decimal places.";
    case "url":
      return `Enter a valid store link up to ${textLimits.productLink.toLocaleString("en-US")} characters, with or without https://. Remove any login details from the link.`;
    case "variant":
      return `Shorten the size, colour or model to ${textLimits.giftVariant.toLocaleString("en-US")} characters or fewer.`;
    case "description":
      return `Shorten the gift description to ${textLimits.giftDescription.toLocaleString("en-US")} characters or fewer.`;
    case "notes":
      return `Shorten the extra notes to ${textLimits.giftNotes.toLocaleString("en-US")} characters or fewer.`;
    default:
      return "Check the gift details. A cash gift cannot include a store link, size or quantity.";
  }
}

export function paymentValidationMessage(field: unknown) {
  switch (field) {
    case "provider":
      return `Enter a wallet or bank name between 1 and ${textLimits.paymentProvider.toLocaleString("en-US")} characters.`;
    case "recipient":
      return `Enter the recipient name shown in your payment app, up to ${textLimits.paymentRecipient.toLocaleString("en-US")} characters.`;
    case "account":
      return `Shorten the account or mobile number to ${textLimits.paymentAccount.toLocaleString("en-US")} characters or fewer.`;
    default:
      return "Confirm that anyone with your wishlist link can see these payment details before saving.";
  }
}

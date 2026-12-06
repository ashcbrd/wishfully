export function giftValidationMessage(field: unknown) {
  switch (field) {
    case "name":
      return "Enter a gift name between 1 and 150 characters.";
    case "price":
      return "Enter an amount from ₱0 to ₱10,000,000, using numbers and up to two decimal places.";
    case "url":
      return "Paste the full store link starting with https://, up to 2,000 characters. Remove any login details from the link.";
    case "variant":
      return "Shorten the size, colour or model to 200 characters or fewer.";
    case "description":
      return "Shorten the gift description to 1,000 characters or fewer.";
    case "notes":
      return "Shorten the extra notes to 500 characters or fewer.";
    default:
      return "Check the gift details. A cash gift cannot include a store link, size or quantity.";
  }
}

export function paymentValidationMessage(field: unknown) {
  switch (field) {
    case "provider":
      return "Enter a wallet or bank name between 1 and 60 characters.";
    case "recipient":
      return "Enter the recipient name shown in your payment app, up to 100 characters.";
    case "account":
      return "Shorten the account or mobile number to 100 characters or fewer.";
    default:
      return "Confirm that anyone with your wishlist link can see these payment details before saving.";
  }
}

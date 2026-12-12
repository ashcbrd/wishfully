import "server-only";
import { wishlistAccount } from "./free-wishlists";
import { ActionError } from "./result";

export async function requirePaymentQrAccount() {
  if (!(await wishlistAccount()))
    throw new ActionError(
      "Sign in with Google to add a bank or wallet QR code.",
    );
}

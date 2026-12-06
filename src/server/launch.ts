import "server-only";
import { eventsEnabled } from "@/domain/launch";

/** Actions can be posted to a different route, so route hiding is not sufficient. */
export function requireEvents() {
  if (!eventsEnabled)
    throw new Error(
      "This feature is not available during the wishlist launch.",
    );
}

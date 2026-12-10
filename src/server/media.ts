import "server-only";
import { createMediaStorage } from "./media-store";
import { service } from "./service";
export function mediaStorage() {
  return createMediaStorage(service(), process.env);
}

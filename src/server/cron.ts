import "server-only";
import { timingSafeEqual } from "node:crypto";
import { required } from "./config";
export function cronAuthorized(request: Request) {
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from("Bearer " + required("CRON_SECRET"));
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

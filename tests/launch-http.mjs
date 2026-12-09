import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { verifyFreeWishlistHttp } from "./free-wishlists-http.mjs";
import { httpOrigin as base } from "./http-origin.mjs";
if (
  process.env.TEST_DATABASE_IS_DISPOSABLE !== "1" ||
  process.env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:54321"
)
  throw new Error("Disposable default local backend required");
for (const path of [
  "/new",
  "/dashboard",
  "/events/test",
  "/events/test/premium",
  "/events/test/seating",
  "/w/test",
  "/i/test",
  "/wishlist/test",
  "/manage/test",
  "/respond/test",
  "/reservations",
  "/recover",
  "/go/test",
  "/payments/result",
  "/api/events/test/export",
  "/api/media/test",
  "/api/calendar/test",
  "/api/qr/test",
  "/api/payments/webhook",
])
  for (const method of ["GET", "POST"])
    assert.equal(
      (await fetch(base + path, { method })).status,
      404,
      `${method} ${path}`,
    );
for (const path of ["/", "/wishlists/new", "/privacy", "/login"]) {
  const response = await fetch(base + path);
  assert.equal(response.status, 200, path);
  const html = await response.text();
  assert(
    !/href="\/(?:new|dashboard|events|reservations|recover|payments)(?:["/])/.test(
      html,
    ),
    `${path} exposes deferred navigation`,
  );
}
assert.equal((await fetch(base + "/api/jobs", { method: "POST" })).status, 401);
assert.equal(
  (await fetch(base + "/api/wishlist-image/not-a-uuid")).status,
  404,
);
console.log(
  "PASS: wishlist launch route and navigation gates, disabled POST routes, private maintenance",
);
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
);
await verifyFreeWishlistHttp(admin, base);

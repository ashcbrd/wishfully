import { verifyFreeWishlistHttp } from "./free-wishlists-http.mjs";
import { httpOrigin as base } from "./http-origin.mjs";
import assert from "node:assert/strict";
import { randomUUID, randomBytes, createHash, createHmac } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
if (
  process.env.TEST_DATABASE_IS_DISPOSABLE !== "1" ||
  !process.env.NEXT_PUBLIC_SUPABASE_URL?.startsWith("http://127.0.0.1:")
)
  throw new Error("Disposable local backend required");
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
);
const email = randomUUID() + "@example.test",
  password = randomUUID() + "A!";
const { data: user, error } = await admin.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
});
if (error) throw error;
const jar = new Map();
const client = createServerClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  {
    cookies: {
      getAll: () => Array.from(jar, ([name, value]) => ({ name, value })),
      setAll: (values) => values.forEach((v) => jar.set(v.name, v.value)),
    },
  },
);
let eid;
try {
  const { error: loginError } = await client.auth.signInWithPassword({
    email,
    password,
  });
  if (loginError) throw loginError;
  const { data: factor, error: mfaError } = await client.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: "Disposable verification",
  });
  if (mfaError) throw mfaError;
  assert(factor.totp.qr_code.startsWith("data:image/svg+xml;"));
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const char of factor.totp.secret.toUpperCase().replaceAll("=", ""))
    bits += alphabet.indexOf(char).toString(2).padStart(5, "0");
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8)
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const hmac = createHmac("sha1", Buffer.from(bytes)).update(counter).digest();
  const offset = hmac[hmac.length - 1] & 15;
  const code = String(
    (hmac.readUInt32BE(offset) & 0x7fffffff) % 1000000,
  ).padStart(6, "0");
  const { error: verifyError } = await client.auth.mfa.challengeAndVerify({
    factorId: factor.id,
    code,
  });
  if (verifyError) throw verifyError;
  const { data: assurance } =
    await client.auth.mfa.getAuthenticatorAssuranceLevel();
  assert.equal(assurance.currentLevel, "aal2");
  const slug = randomBytes(18).toString("hex");
  const { data: e, error: insertError } = await client
    .from("events")
    .insert({
      owner_id: user.user.id,
      slug,
      title: "HTTP fixture",
      starts_at: new Date().toISOString(),
      location: "Test venue",
      minimum: 0,
      maximum: 10000,
    })
    .select("id,invitation_slug")
    .single();
  if (insertError) throw insertError;
  eid = e.id;
  const { data: i, error: itemError } = await client
    .from("items")
    .insert({ event_id: eid, name: "Fixture gift", price: 100, quantity: 1 })
    .select("id")
    .single();
  if (itemError) throw itemError;
  const { error: publishError } = await client.rpc("set_event_state", {
    eid,
    target: "published",
  });
  if (publishError) throw publishError;
  const secret = randomBytes(32).toString("hex"),
    hash = createHash("sha256").update(secret).digest("hex");
  const { error: reserveError } = await admin.rpc("reserve_gift_v2", {
    public_slug: slug,
    gift: i.id,
    units: 1,
    session_digest: hash,
    token_digest: hash,
    invite_digest: "",
  });
  if (reserveError) throw reserveError;
  const cookie = Array.from(
    jar,
    ([k, v]) => k + "=" + encodeURIComponent(v),
  ).join("; ");
  const host = await fetch(base + "/api/events/" + eid + "/export", {
    headers: { cookie },
  });
  assert.equal(host.status, 200);
  const exported = await host.text();
  assert(
    !/token_hash|session_hash|recovery_email|recovery_token_encrypted/.test(
      exported,
    ),
  );
  assert.equal(
    (await fetch(base + "/api/events/" + eid + "/export")).status,
    401,
  );
  const shared = await fetch(base + "/w/" + slug);
  assert.equal(shared.status, 200);
  assert(shared.headers.get("cache-control").includes("no-store"));
  assert(shared.headers.get("content-security-policy").includes("'nonce-"));
  assert.equal(shared.headers.get("referrer-policy"), "no-referrer");
  const html = await shared.text();
  assert(html.includes("Fixture gift"));
  assert(!html.includes(secret));
  assert(!html.includes(email));
  const invitation = await fetch(base + "/i/" + e.invitation_slug);
  assert.equal(invitation.status, 200);
  const invitationHtml = await invitation.text();
  assert(invitationHtml.includes("HTTP fixture"));
  assert(!invitationHtml.includes("Fixture gift"));
  assert(!invitationHtml.includes(slug));
  assert(!invitationHtml.includes(secret));
  const wrongView = await fetch(base + "/wishlist/" + e.invitation_slug);
  assert(!(await wrongView.text()).includes("Fixture gift"));
  const inviteCalendar = await fetch(
    base + "/api/calendar/" + e.invitation_slug + "?view=invitation",
  );
  assert((await inviteCalendar.text()).includes("BEGIN:VCALENDAR"));
  const inviteQr = await fetch(
    base + "/api/qr/" + e.invitation_slug + "?view=invitation",
  );
  assert.equal(inviteQr.headers.get("content-type"), "image/png");
  const qr = await fetch(base + "/api/qr/" + slug);
  assert.equal(qr.headers.get("content-type"), "image/png");
  assert((await qr.arrayBuffer()).byteLength > 100);
  const calendar = await fetch(base + "/api/calendar/" + slug);
  assert((await calendar.text()).includes("BEGIN:VCALENDAR"));
  assert.equal(
    (await fetch(base + "/api/jobs", { method: "POST" })).status,
    401,
  );
  assert.equal((await fetch(base + "/api/jobs")).status, 405);
  assert.equal(
    (
      await fetch(base + "/api/payments/webhook", {
        method: "POST",
        body: "{}",
      })
    ).status,
    503,
  );
  const maintenance = await fetch(base + "/api/jobs", {
    method: "POST",
    headers: { Authorization: "Bearer " + process.env.CRON_SECRET },
  });
  assert.equal(maintenance.status, 200);
  assert.equal(
    (
      await fetch(base + "/api/health", {
        headers: { Authorization: "Bearer " + process.env.CRON_SECRET },
      })
    ).status,
    200,
  );
  await verifyFreeWishlistHttp(admin, base);
  console.log(
    "PASS: real HTTP host/guest exports, private DTOs, CSP/cache/referrer headers, QR, calendar, disabled checkout, authenticated maintenance and health",
  );
} finally {
  if (eid) await admin.from("events").delete().eq("id", eid);
  await admin.auth.admin.deleteUser(user.user.id);
}

# Wishlist and invitation app

A Philippines-focused web application for creating wishlists and sharing them by link or QR code, with event invitations and RSVP as an additional flow. Free standalone wishlists need no account and have no gift reservations. Event hosts sign in; their guests can RSVP and reserve gifts without accounts. The app uses the approved playful editorial design. Free and Premium application code is included. Paid checkout and affiliate monetization default to **off**.

Read [implementation status](docs/IMPLEMENTATION_STATUS.md) and [verification evidence](docs/VERIFICATION.md). This is a local development delivery, not an approved public release. Real provider activation, deployment validation, physical-device testing and independent security review remain release gates.

## Run locally

Use Node 24 LTS, npm, Docker, Supabase CLI, and PostgreSQL client tools. Direct npm dependencies and the lockfile are pinned. TypeScript 6.0.3 is intentional: the installed ESLint integration does not support TypeScript 7 yet.

```sh
npm ci
supabase start --exclude studio,imgproxy,realtime,logflare,vector,supavisor,edge-runtime
supabase migration up --local
node scripts/local-env.mjs
npm run dev
```

Open `http://127.0.0.1:3000`. The environment generator creates `.env.local` using your local Supabase keys and random development encryption/cron keys. It refuses to overwrite an existing file. If `.env.local` already exists, retain it and compare it with `.env.example`; do not regenerate the encryption key casually.

Create a host account through `/login`, or start a browser-local draft at `/new` before signing in. Local Supabase email confirmation is disabled in the included development configuration. Enable confirmation and configure SMTP before staging or production. Never reuse this local authentication configuration in production unchanged.

The already-created local `.env.local` is ignored and is **not** part of the source archive. No live payment or email credentials were added.

## Implemented surfaces

- Browser-local drafts and artwork, host authentication/recovery/MFA, event editing, invitation templates/presets, cover cropping, publication and expiration.
- Separate invitation-only and invitation + wishlist links for the same event, a separate event-linked wishlist URL, copy/share, PNG QR codes, map links and calendar downloads.
- Household access/revocation, capacity/deadlines, account-free RSVP edits, offline replies, counts, guest contact instructions and copyable reminder text.
- PHP price bounds, gift details/images/notes/variants/quantities, retailer links, availability, anonymous atomic reservations, purchase reporting, cancellation, secure ownership cookies and private links.
- Optional encrypted email recovery for gift and RSVP links; link rotation; owner/co-host privacy; exports; deletion/restore controls.
- Premium custom questions, branding controls, gallery, co-hosts, scheduled/cancelable reminders, tables/chairs, assignments, published personal seats, printable lists and draggable/keyboard-accessible table layouts.
- Maya-hosted checkout adapter, verified settlement/reconciliation, event passes, receipts/history and reversal review. Merchant credentials and live tests are still required.
- Approved affiliate-template adapter with exact-domain checks, disclosure and original-link fallback. No retailer approval or commission reporting is simulated.
- Maintenance/outbox jobs, expiry notices, media/record cleanup, aggregate metrics, abuse reports, administrator MFA, operational health, verified backup manifests, media restoration and deletion-ledger replay tools.

## Free wishlists without an account

Open `/wishlists/new`, name the list, then add up to 30 gift ideas with PHP prices, optional photos and HTTPS store links. Creation opens a private editing page. Save that editing link securely; the browser also remembers the most recently created wishlist for 30 days. No account or email recovery is required or offered.

Share the **public** `/wishlists/[slug]` link or its downloadable PNG QR code. Visitors can browse and open store links without signing in. There are no reserve, bought or RSVP controls, and duplicate gifts remain possible. Anyone holding the public link can forward it.

The list expires 30 elapsed days after creation. Edits do not extend it. The private link allows editing and immediate permanent deletion. Scheduled maintenance removes expired content and orphaned photos; a small deletion tombstone prevents accidental revival during recovery. Apply `202612050001_free_wishlists.sql` before using this feature. Existing event-linked wishlists, invitations, reservations and Premium tools retain their original behavior.

## Configuration later

Copy values from `.env.example` into your deployment secret store. The required backend values are the Supabase URL, publishable key and **server-only** service-role key. Optional integrations require:

| Integration                      | Configuration                                                                       |
| -------------------------------- | ----------------------------------------------------------------------------------- |
| Recovery, reminders and receipts | `DATA_ENCRYPTION_KEY`, `RESEND_API_KEY`, `EMAIL_FROM`                               |
| Maintenance and monitoring       | `CRON_SECRET`; authenticated POST `/api/jobs` every five minutes; GET `/api/health` |
| Administration                   | `ADMIN_USER_IDS`; production sessions must verify an authenticator                  |
| Maya checkout                    | `MAYA_PUBLIC_KEY`, `MAYA_SECRET_KEY`, `MAYA_ENVIRONMENT`, `ENABLE_PREMIUM_CHECKOUT` |
| Affiliates                       | Approved merchant rules in `AFFILIATE_RULES_JSON`, then `ENABLE_AFFILIATES`         |
| Public origin                    | HTTPS `APP_ORIGIN`, matching authentication redirect configuration                  |

The ₱299 Premium price remains the agreed experiment. Do not enable checkout until the price, terms/refund policy and merchant methods are adopted and tested. GCash, Maya, cards and Apple Pay are offered by the merchant’s enabled checkout configuration; the app does not claim an unavailable method is active.

## Checks

```sh
npm run format:check
npm run check
npm run secrets
TEST_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres TEST_DATABASE_IS_DISPOSABLE=1 npm run test:db
TEST_DATABASE_IS_DISPOSABLE=1 npm run test:http
npm run test:e2e
```

The repeatable, destructive-to-its-own-fixtures local recovery drill is documented in [operations](docs/OPERATIONS.md); run it only against the disposable local backend with app/cron writers stopped. `npm run test:backup` runs its three pure integrity checks.

`test:http` requires the app to be running. Database tests and browser fixtures require an explicitly disposable local backend. `test:e2e` additionally needs Playwright Chromium installed. Gitleaks 8.30.1 is a separately installed CLI; it is intentionally listed as an external binary in Knip. CI contains pinned actions, source checks, dependency/secret scans, database tests and the browser suite. CI has not been executed on a hosted repository in this session.

## Structure and design flexibility

Wishfully uses original geometric illustrations with matte grain, contrasting colour faces and transparent backgrounds, alongside matching hand-authored SVGs for small controls. [ICON_SYSTEM.md](docs/ICON_SYSTEM.md) records the size and accessibility rules; [ARTWORK_DIRECTION.md](docs/ARTWORK_DIRECTION.md) records the reference treatment, shared asset paths and generation prompts. Keep new artwork within this family.

`src/domain` contains pure validation and transformations. `src/server` contains protected adapters. Server actions orchestrate operations; PostgreSQL functions own authorization, quantity, entitlement and lifecycle invariants. `src/components/home` provides the reference-inspired expanding card hero, original sculptural artwork, scroll reveals, four photographic celebration scenes, reduced-motion support and clearly labeled interactive samples using scoped CSS Modules. See [the reference comparison](docs/REFERENCE_DESIGN.md) for the complete video mapping and design verification. `AppFrame` shares the Wishfully brand across host and guest navigation. Other `src/components` and `src/app/style.css` apply the same system typography, white surfaces, charcoal actions, lighter headings, blush panels and burgundy accents to working screens. Event content, versioned template identifiers and layout data remain separate from visual styling. A redesign should not move permission or reservation rules into components.

Future supplier checkout/dropshipping, agency teams/mobile apps and fully real-time 3D scenes remain separate releases, as required by the [product specification](https://chatgpt.com/space/page_de5b9ed9eadc8191b894ec149c67db91) and [implementation plan](https://chatgpt.com/space/page_9a62bc420f9481918e5c890122981005).

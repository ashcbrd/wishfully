# Wishfully: wishlist launch

A Philippines-focused wishlist app for sharing gift ideas and cash gifts by link or QR code. The default launch needs no account and has no reservations or payment processing. Cash gifts support creator-named wallets, banks and other receiving methods, with optional account details and uploaded payment QR codes.

Invitation, RSVP, reservation and Premium implementations remain in the repository behind `NEXT_PUBLIC_ENABLE_EVENTS=false` (the default). The homepage, navigation, previews and metadata focus on wishlists. Deferred routes return 404 and their server actions reject calls even when posted to another URL. Re-enable events only by setting the flag to `true` **before building** and redeploying. Paid checkout remains separately off.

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

Start a wishlist at `/wishlists/new`. Creators can optionally sign in or create a free account at `/login` using an emailed six-digit code, then find saved lists at `/wishlists/mine`. Local test emails appear at `http://127.0.0.1:54324`. New event-host signup and `/new` remain disabled in the launch configuration. Enable email confirmation, configure SMTP and install the supplied OTP email templates before staging or production. Never reuse the local authentication configuration in production unchanged.

The already-created local `.env.local` is ignored and is **not** part of the source archive. No live payment or email credentials were added.

## Preserved invitation and Premium surfaces (hidden for launch)

- Browser-local drafts and artwork, host authentication/recovery/MFA, event editing, invitation templates/presets, cover cropping, publication and expiration.
- Separate invitation-only and invitation + wishlist links for the same event, a separate event-linked wishlist URL, copy/share, PNG QR codes, map links and calendar downloads.
- Household access/revocation, capacity/deadlines, account-free RSVP edits, offline replies, counts, guest contact instructions and copyable reminder text.
- PHP price bounds, gift details/images/notes/variants/quantities, retailer links, availability, anonymous atomic reservations, purchase reporting, cancellation, secure ownership cookies and private links.
- Optional encrypted email recovery for gift and RSVP links; link rotation; owner/co-host privacy; exports; deletion/restore controls.
- Premium custom questions, branding controls, gallery, co-hosts, scheduled/cancelable reminders, tables/chairs, assignments, published personal seats, printable lists and draggable/keyboard-accessible table layouts.
- Maya-hosted checkout adapter, verified settlement/reconciliation, event passes, receipts/history and reversal review. Merchant credentials and live tests are still required.
- Approved affiliate-template adapter with exact-domain checks, disclosure and original-link fallback. No retailer approval or commission reporting is simulated.
- Maintenance/outbox jobs, expiry notices, media/record cleanup, aggregate metrics, abuse reports, administrator MFA, operational health, verified backup manifests, media restoration and deletion-ledger replay tools.

## Free wishlists and optional accounts

Open `/wishlists/new`, name the list, then add up to **10 items without an account**, or **20 with a free account**. A cash gift counts as one item, regardless of its receiving methods. Choose an item with a PHP price, optional photo and HTTPS store link, or a cash gift with an optional savings goal. Each cash gift supports up to three provider-neutral receiving methods. Enter a wallet/bank label, recipient name and optional account number, confirm public visibility, then upload a receiving QR. Empty methods are not displayed as guest controls until account details or a QR are present.

Anonymous creation opens a private editing page. Keep that editing link securely; the browser remembers the most recently created wishlist for 30 days. “Save to a free account” links the existing wishlist after email verification, preserving its gifts, images, public URL, QR and original expiry. After linking, editing requires the owner’s account; an old private link redirects to the account editor. The `/wishlists/mine` dashboard recovers saved lists on another device. Public links cannot claim ownership or recover an anonymous list. Signed-in creation saves directly to the account. Legacy lists above the new cap retain every gift and permit editing/removal; new additions require available space. The database enforces limits under concurrent writes.

Share the **public** `/wishlists/[slug]` link or its downloadable PNG QR code. Visitors can browse, open store links, view/download payment QRs as PNGs and copy account details without signing in. Wishfully does not hold money, verify recipients, record contributions or confirm transfers. There are no reserve, bought or RSVP controls, and duplicate gifts remain possible. Anyone holding the public link can forward it.

The list expires 30 elapsed days after creation. Editing or saving to an account does not extend it. Creators can permanently delete their lists. Account deletion hides linked lists and media immediately, with the existing 30-day cancellation period; wishlist expiry still applies. Account data exports include saved wishlist gifts and receiving details without management credentials. Scheduled maintenance removes expired content and orphaned photos; deletion tombstones prevent accidental revival during recovery, including account-cascade deletions. Apply all migrations through `202612070002_wishlist_accounts.sql` before using this feature. Payment QRs use lossless WebP storage without cropping/resizing; PNG downloads preserve their pixels. Existing event records and Premium scope are preserved.

## Configuration later

Copy values from `.env.example` into your deployment secret store. The required backend values are the Supabase URL, publishable key and **server-only** service-role key. Optional integrations require:

| Integration                      | Configuration                                                                                                                                                              |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Recovery, reminders and receipts | `DATA_ENCRYPTION_KEY`, `RESEND_API_KEY`, `EMAIL_FROM`                                                                                                                      |
| Wishlist account sign-in         | Supabase Auth SMTP, email signup enabled, confirmation enabled, six-digit OTP and both supplied email templates; `DATA_ENCRYPTION_KEY` protects the pending sign-in cookie |
| Maintenance and monitoring       | `CRON_SECRET`; authenticated POST `/api/jobs` every five minutes; GET `/api/health`                                                                                        |
| Administration                   | `ADMIN_USER_IDS`; production sessions must verify an authenticator                                                                                                         |
| Launch mode                      | `NEXT_PUBLIC_ENABLE_EVENTS=false` at build time; enable only for the later event release                                                                                   |
| Maya checkout                    | `MAYA_PUBLIC_KEY`, `MAYA_SECRET_KEY`, `MAYA_ENVIRONMENT`, `ENABLE_PREMIUM_CHECKOUT`                                                                                        |
| Affiliates                       | Approved merchant rules in `AFFILIATE_RULES_JSON`, then `ENABLE_AFFILIATES`                                                                                                |
| Public origin                    | HTTPS `APP_ORIGIN`, matching authentication redirect configuration                                                                                                         |

The ₱299 Premium price remains the agreed experiment. Do not enable checkout until the price, terms/refund policy and merchant methods are adopted and tested. GCash, Maya, cards and Apple Pay are offered by the merchant’s enabled checkout configuration; the app does not claim an unavailable method is active.

## Checks

```sh
npm run format:check
npm run check
npm run secrets
TEST_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres TEST_DATABASE_IS_DISPOSABLE=1 npm run test:db
TEST_DATABASE_IS_DISPOSABLE=1 npm run test:launch:http
# With an events-enabled build, run npm run test:http instead.
npm run test:e2e
```

The repeatable, destructive-to-its-own-fixtures local recovery drill is documented in [operations](docs/OPERATIONS.md); run it only against the disposable local backend with app/cron writers stopped. `npm run test:backup` runs its three pure integrity checks.

`test:launch:http` and `test:http` require the matching production build to be running with an HTTPS `APP_ORIGIN`. For local production verification use a non-production HTTPS origin such as `https://example.test`; local interactive development uses `npm run dev` and the local HTTP origin. Set `PLAYWRIGHT_CHANNEL=chrome` to use an installed Chrome instead of bundled Chromium. Database tests and browser fixtures require an explicitly disposable local backend. `test:e2e` additionally needs Playwright Chromium installed. Gitleaks 8.30.1 is a separately installed CLI; it is intentionally listed as an external binary in Knip. CI contains pinned actions, source checks, dependency/secret scans, database tests and the browser suite. CI has not been executed on a hosted repository in this session.

## Structure and design flexibility

Wishfully uses original geometric illustrations with matte grain, contrasting colour faces and transparent backgrounds, alongside matching hand-authored SVGs for small controls. [ICON_SYSTEM.md](docs/ICON_SYSTEM.md) records the size and accessibility rules; [ARTWORK_DIRECTION.md](docs/ARTWORK_DIRECTION.md) records the reference treatment, shared asset paths and generation prompts. Keep new artwork within this family.

`src/domain` contains pure validation and transformations. `src/server` contains protected adapters. Server actions orchestrate operations; PostgreSQL functions own authorization, quantity, entitlement and lifecycle invariants. `src/components/home` provides the reference-inspired expanding card hero, original sculptural artwork, scroll reveals, four photographic celebration scenes, reduced-motion support and clearly labeled interactive samples using scoped CSS Modules. See [the reference comparison](docs/REFERENCE_DESIGN.md) for the complete video mapping and design verification. `AppFrame` shares the Wishfully brand across host and guest navigation. Other `src/components` and `src/app/style.css` apply the same system typography, white surfaces, charcoal actions, lighter headings, blush panels and burgundy accents to working screens. Event content, versioned template identifiers and layout data remain separate from visual styling. A redesign should not move permission or reservation rules into components.

Future supplier checkout/dropshipping, agency teams/mobile apps and fully real-time 3D scenes remain separate releases, as required by the [product specification](https://chatgpt.com/space/page_de5b9ed9eadc8191b894ec149c67db91) and [implementation plan](https://chatgpt.com/space/page_9a62bc420f9481918e5c890122981005).

## Copy, guides and discoverability

`/guides` contains three first-party product guides: making a Christmas wishlist, adding cash gifts, and sharing the correct link or QR. Copy distinguishes private editing from public sharing, identifies optional fields, explains the 30-day expiry in Philippine time, and avoids claims about payment processing or gift reservations.

`SEARCH_INDEXING=false` keeps local/staging pages out of search. On the public deployment, a valid HTTPS `APP_ORIGIN` plus `SEARCH_INDEXING=true` enables the homepage and guides only. Personal lists and editing pages remain `noindex`. Canonical URLs and Open Graph/Twitter previews use the configured public origin; the generic `/share-image` never includes payment details. Add the real `SITE_OPERATOR_NAME` and `PRIVACY_CONTACT_EMAIL` for the privacy page. See [operations](docs/OPERATIONS.md) for the launch steps and remaining requirements.

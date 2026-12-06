# Operations and deployment

## Required setup

1. Create the production Supabase project in the chosen region. Apply migrations in numeric order after a backup. Use a separate staging project. Keep service credentials server-only.
2. Enable host email confirmation, configure SMTP, exact site URL and `/auth/callback` recovery redirects. Test signup/reset/MFA against the deployed origin.
3. Deploy the Node app or the provided Docker image. The image runs as the unprivileged `node` user. Build with the correct public Supabase URL/key; inject server secrets at runtime. Pin the final base-image digest during release promotion.
4. Set HTTPS `APP_ORIGIN`; terminate TLS at trusted infrastructure. The origin must not be user-controlled. Enforce HTTPS at that edge and verify nonce CSP, HSTS, referrer and private/no-store headers on the deployed responses.
5. Configure upload/body/timeout limits and object-storage quotas. Only enable `TRUST_PROXY=true` if the ingress overwrites client-supplied `x-forwarded-for`; test spoofed headers. Otherwise the shared fallback bucket is intentionally conservative.
6. Configure Resend with a verified sender and a stable random 32-byte Base64 encryption key. Do not rotate the key without decrypting/re-encrypting existing recovery/outbox data and rebuilding keyed email lookups under a reviewed migration.
7. Schedule authenticated **POST** `/api/jobs` every five minutes. Send `Authorization: Bearer <CRON_SECRET>` in the header, not a query string. Monitor authenticated GET `/api/health`; alert on stale maintenance, failed jobs, payment errors and backlog.
8. Add administrator user UUIDs to `ADMIN_USER_IDS`. Administrators enroll and verify an authenticator under Account before using `/admin` in production. No default administrator is seeded.

## Payments and affiliates

Checkout is off by default. Adopt the ₱299 experiment and publish operator identity, price/terms/refund policy and support contacts before enabling it. Configure Maya public/secret keys, sandbox first. Register POST `/api/payments/webhook` with the provider. It accepts a notification only as a hint: it looks up the local provider ID and fetches the authenticated provider transaction, checking exact amount/currency/reference before an idempotent database settlement. Jobs reconcile missed notifications.

Test successful, failed, expired, canceled, mismatched, duplicate, delayed and out-of-order events. Verify the actual enabled GCash/Maya/card/Apple Pay methods in the merchant account. Review unknown checkout-creation outcomes using the reference number before issuing another checkout. A timeout is not proof of failure. Confirm refunds/voids in the provider dashboard; reconcile the transaction and review entitlement changes. No automatic merchant refund API is offered before the policy/provider workflow is tested.

`AFFILIATE_RULES_JSON` contains approved rules such as `[{"merchantHosts":["merchant.example"],"affiliateHosts":["approved.example"],"template":"https://approved.example/link?url={url}"}]`. These are example domains, not working affiliate programs. Get approval for private wishlist pages and each retailer's required link format. The fallback keeps original product URLs usable. Do not interpret clicks or guest-reported purchases as verified commissions.

Official implementation references: [Maya create checkout](https://developers.maya.ph/reference/createv1checkout), [Maya one-time checkout](https://developers.maya.ph/reference/accept-one-time-payment-using-maya-checkout), [Resend send email](https://resend.com/docs/api-reference/emails/send-email).

## Jobs and incidents

Outbox claims use SKIP LOCKED leases, bounded retries and stable provider idempotency keys. After an uncertain delivery is older than the provider's idempotency window, automatic resend stops for manual review. Failed references are visible to administrators without exposing message payloads. Match the reference in the provider dashboard before retrying or contacting a recipient. Canceling a pending reminder clears its encrypted payload; a message already dispatched cannot be recalled.

Error logs contain a generated reference and error type, not request bodies, private links or recovery addresses. Configure infrastructure logs to redact `/manage/*`, `/respond/*`, `/wishlists/edit/*`, invite query strings, cookies, authorization and provider payloads. Application redaction does not automatically redact reverse-proxy access logs.

For an incident: restrict the affected feature/traffic; preserve redacted evidence; identify affected records; rotate compromised provider/cron credentials; revoke management links where needed; reconcile payments/quantities; apply a corrective migration or compatible application rollback; rerun authorization and concurrency tests; communicate through the named support owner. Do not revert an applied migration by deleting its file.

## Backup and restore

Use encrypted provider-managed database backups plus an object-storage backup, with adopted retention/RPO/RTO. The development helper `scripts/backup.mjs` exports the application's `public`, `auth`, `storage`, `extensions` and `supabase_migrations` schemas, the required `pgcrypto` extension, media and a deletion ledger. It deliberately excludes unrelated platform internals. It is a scoped application archive, not a full Supabase platform backup or a drop-in managed-project migration.

Stop application writers and cron first; set `BACKUP_READ_ONLY_WINDOW=confirmed` and `BACKUP_DATABASE_URL`, then run `node --env-file=.env.local scripts/backup.mjs /absolute/private/destination`. The directory must not exist. Files are created with restrictive permissions, but **filesystem permissions are not backup encryption**; encrypt the destination before off-machine retention. Keep the encryption key, provider secrets and deployment configuration separately in the secret manager.

Version 2 manifests contain size and SHA-256 checks for the database archive, ledger and each downloaded media file. Run `node scripts/verify-backup.mjs /path/to/backup` before recovery. Missing/damaged files, duplicate paths, unexpected paths and symlinked entries fail verification. Checksums detect corruption; they do not authenticate an untrusted backup source. Do not edit a backup while verification/restoration is running. Earlier version 1 manifests are rejected; make a new verified snapshot rather than inventing checksums for an unverified old archive.

Restore into an isolated, compatible environment with the expected Supabase roles/extensions and sufficient restore privileges. The local drill creates a uniquely named empty database, restores the scoped archive as the local `supabase_admin` role and reruns application authorization/transaction tests there. Do not replay this archive wholesale into an existing managed Supabase project's platform schemas. Follow Supabase's [managed backup/restore procedure](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) for that environment; application media remains a separate backup concern. Verify function ownership, grants, auth settings and service versions on the actual staging target.

Preserve the latest deletion ledger independently of older snapshots. Before restoring media or admitting traffic, replay the **newest** ledger using `RESTORE_READ_ONLY_WINDOW=confirmed node --env-file=.env.local scripts/replay-deletions.mjs /path/to/current-ledger.json`. Use the restored environment's secrets, never production mail/payment dispatch. Then run `RESTORE_READ_ONLY_WINDOW=confirmed node --env-file=.env.local scripts/restore-media.mjs /path/to/backup`. It verifies the archive, uploads only ready objects still referenced by surviving events or standalone wishlist gifts, skips orphaned/deleted objects, treats identical existing objects as successful retries, and refuses to overwrite different content. Run authenticated maintenance afterward to remove orphan objects and verify expired access, object availability and authorization before allowing traffic. Never treat an old snapshot's ledger as proof that later deletion requests did not occur.

The repeatable local drill is `TEST_DATABASE_IS_DISPOSABLE=1 TEST_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres npm run test:recovery`. It requires the default local Supabase ports, PostgreSQL client tools compatible with the server, no running app/cron writers, and local database-create privileges. It creates and cleans its own synthetic accounts/events/wishlists, storage objects, temporary database and files. It also checks deletion replay, byte-exact media recovery, retry behavior and conflicting-object refusal. Do not run it against shared staging or production.

The local drill passed. The complete chosen-infrastructure restore/RPO/RTO exercise remains a release gate; local success does not establish a production recovery guarantee.

## Human ownership required before launch

Assign deployment, security/incident, billing/refunds, privacy requests and support owners. Set the expected concurrent workload and staging latency/cost budget. Protect release branches and require CI plus review for auth, token, payment and deletion changes. Arrange the independent security review and physical-device pilot. These controls require real infrastructure and accountable people; code cannot activate them by itself.

## Standalone wishlist operations

Apply `202612050001_free_wishlists.sql` before serving the new routes. It creates service-only standalone tables, the private `free-wishlist-media` WebP bucket and moderation support. No new third-party API keys are required beyond the existing backend and scheduler configuration.

The existing authenticated job deletes expired lists, orphans unfinished uploads after one hour, and removes at most 100 orphan photos per run. Failed storage removal preserves the manifest for a later retry. Monitor storage volume and cleanup backlog; without a running scheduler, expired content is inaccessible but remains stored. Editing cannot restart the 30-day clock.

Backups now include `free-media/` objects and a `wishlists` array in the deletion ledger. Older ledgers without that array are refused when the restore target contains standalone lists. Preserve the newest ledger separately from snapshots. The scoped archive explicitly includes `pgcrypto` because the existing invitation-slug default depends on it. Run the recovery drill with app/cron writers stopped before infrastructure promotion.

## Wishlist launch configuration, 7 December 2026

- Apply migrations through `202612070002_wishlist_accounts.sql` before the new app build. No event records or existing gifts are removed. Account ownership is optional; insertion limits are 10 anonymous items and 20 account-owned items per list.
- Leave `NEXT_PUBLIC_ENABLE_EVENTS=false` at **build time**, and keep `ENABLE_PREMIUM_CHECKOUT=false` and affiliates off. Re-enabling requires a rebuild, event acceptance tests and the preserved provider/release gates. Existing accounts can still use security/deletion tools; event-host signup is gated.
- No payment-provider keys are needed for cash gifts. These are uploaded receiving QRs and plain recipient details, not Wishfully checkout integrations. Do not advertise verified payments or automatic progress totals.
- Maintain the authenticated five-minute cleanup schedule. It removes cash payment records with expired/deleted lists and retries object deletion for replaced/removed QRs. A stopped scheduler does not extend page/image access, but does allow stored data to accumulate.
- Photos and QR codes still use Supabase Storage; R2 migration was discussed but is not part of this change. New lists allow 10 anonymous or 20 account-owned items and three QR images per cash gift, plus at most three pending uploads per list. Existing larger lists retain their gifts. Apply ingress/global storage controls for an anonymous public launch.
- The CI matrix runs wishlist launch gates in false mode and the retained event HTTP/browser suite in true mode. Local browser tests can use installed Chrome with `PLAYWRIGHT_CHANNEL=chrome`; CI installs bundled Chromium. Build and runtime must use matching feature configuration.
- Publish operator identity, contact details and terms, configure the production origin/backend/scheduler and complete the existing device, load and independent-review gates before public deployment. No public deployment is performed by this code change.

## Optional wishlist accounts

Deploy `202612070002_wishlist_accounts.sql` before this application version. It replaces the old four-argument creation RPC with a compatible optional owner argument, adds account ownership and enforces 10/20 item limits under the existing list-row lock. Historical lists over their new cap remain readable and editable. Do not delete gifts to enforce the new limits.

Configure Supabase Auth email signup, email confirmation and a real SMTP provider. Install `supabase/templates/wishlist-code.html` as both the **Magic Link** and **Confirm Signup** template, with six-digit OTPs. The app uses `signInWithOtp` and `verifyOtp`; it does not send authentication mail through the optional Resend outbox. Keep password-confirmation links available for the deferred event workflow. Set exact Site URL and `/auth/callback` redirect allowlists. The app accepts a pending email challenge for ten minutes; use an OTP expiry of ten minutes or less on the deployed Auth service. Test both first signup and returning-user email codes on the deployed origin. The local CLI configuration uses the templates automatically; restart local Supabase after template/config changes without resetting data.

`DATA_ENCRYPTION_KEY` is required for the encrypted pending-email cookie. The pending claim capability and session are HTTP-only, SameSite=Lax and Secure in production. Redact cookies and OTP request bodies from logs. Rate limits apply to sending and verifying codes by trusted client IP and keyed email digest. Configure the trusted proxy correctly before launch; the local fallback is one shared bucket. Configure provider rate limits and mail delivery monitoring for the expected volume.

Linking requires a verified active account and the list's private editing capability. It does not change public URLs, media, QR codes or expiry. Once linked, all application mutations require the account owner. Export includes only that account's saved lists; no management hashes are exported. Deletion requests hide saved lists and images immediately; cancellation restores only unexpired lists. Account purging cascades list deletion and records wishlist tombstones before orphaned images are cleaned by the job. Anonymous lists remain separate from account deletion.

Run `e2e/wishlist-account.spec.ts` only against disposable local Supabase with Mailpit at port 54324. It sends synthetic `example.test` emails locally and cleans its own mail, accounts, lists and media. It never uses real recipients. Existing browser tests still cover anonymous creation and cash payment QR uploads. Production SMTP and physical-device acceptance remain deployment work.

## Public search and sharing metadata

Keep `SEARCH_INDEXING=false` on local and staging deployments. At public launch, set a real HTTPS `APP_ORIGIN` and explicitly enable `SEARCH_INDEXING=true`. The origin must contain no path, credentials, query or fragment. Only `/` and the editorial `/guides` pages are eligible for indexing and the sitemap. Creation, private editing, public personal wishlists, accounts and deferred features retain `noindex`. Do not remove the root default to enable marketing pages.

`/robots.txt` allows crawling so engines can read each page's `noindex` directive. This is not access control. Private editing URLs must never be published or added to a sitemap. The social image is generic and contains no wishlist, recipient, account, QR or editing-credential data. Shared wishlist metadata uses the public title and URL only. Social-platform caching/import must be tested after the real domain is configured.

Set the real `SITE_OPERATOR_NAME` and valid `PRIVACY_CONTACT_EMAIL` before launch. Until both are supplied, privacy copy clearly identifies the development state. Final terms, deployment checks and the existing release gates remain required. Confirm the production sitemap contains only the intended marketing URLs and submit that sitemap in Search Console; ranking and traffic are not verified by local tests.

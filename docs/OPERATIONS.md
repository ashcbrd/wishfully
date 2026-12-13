# Operations and deployment

## Public identity and Google ownership verification

`SITE_OPERATOR_NAME` and `PRIVACY_CONTACT_EMAIL` populate the public privacy policy. The user approved Asther Louie Cabardo and astherlouie.cabardo@gmail.com on 10 December 2026. `GOOGLE_SITE_VERIFICATION` adds Google's supplied public verification tag to the homepage metadata. Preserve it after Search Console verification. These settings are configured only on the web service and do not change authentication secrets, scopes or redirects.

Google Auth Platform branding is already named Wishfully. Showing that name on Google's account chooser requires brand verification, which is separate from working Google sign-in. Follow the Verification Center findings and record actual results; do not mark branding approved just because the display name is saved. No paid Supabase custom domain is enabled.

## Required setup

1. Create the production Supabase project in the chosen region. Apply migrations in numeric order after a backup. Use a separate staging project. Keep service credentials server-only.
2. Configure Google as the only account provider, disable Email, and use the exact site URL and `/auth/google/callback` redirect. Test Google signup, returning login and sign-out against the deployed origin.
3. Deploy the Node app or the provided Docker image. The image runs as the unprivileged `node` user. Build with the correct public Supabase URL/key; inject server secrets at runtime. Pin the final base-image digest during release promotion.
4. Set HTTPS `APP_ORIGIN`; terminate TLS at trusted infrastructure. The origin must not be user-controlled. Enforce HTTPS at that edge and verify nonce CSP, HSTS, referrer and private/no-store headers on the deployed responses.
5. Configure upload/body/timeout limits and object-storage quotas. Only enable `TRUST_PROXY=true` if the ingress overwrites client-supplied `x-forwarded-for`; test spoofed headers. Otherwise the shared fallback bucket is intentionally conservative.
6. Configure Resend with a verified sender and a stable random 32-byte Base64 encryption key. Do not rotate the key without decrypting/re-encrypting existing recovery/outbox data and rebuilding keyed email lookups under a reviewed migration.
7. Schedule authenticated **POST** `/api/jobs` every five minutes. Send `Authorization: Bearer <CRON_SECRET>` in the header, not a query string. Monitor authenticated GET `/api/health`; alert on stale maintenance, failed jobs, payment errors and backlog.
8. Add administrator user UUIDs to `ADMIN_USER_IDS`. Only server-authenticated accounts on this allowlist may use `/admin`. Account authenticator setup has been removed; Google sign-in is the user authentication flow. No default administrator is seeded.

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

- Apply migrations through `202612070003_wishlist_themes.sql` before the new app build. No event records or existing gifts are removed. Account ownership is optional; insertion limits are 10 anonymous items and 20 account-owned items per list. Existing lists receive the Wishfully palette by default.
- Leave `NEXT_PUBLIC_ENABLE_EVENTS=false` at **build time**, and keep `ENABLE_PREMIUM_CHECKOUT=false` and affiliates off. Re-enabling requires a rebuild, event acceptance tests and the preserved provider/release gates. Existing accounts can still use security/deletion tools; event-host signup is gated.
- No payment-provider keys are needed for cash gifts. These are uploaded receiving QRs and plain recipient details, not Wishfully checkout integrations. Do not advertise verified payments or automatic progress totals.
- Maintain the authenticated five-minute cleanup schedule. It removes cash payment records with expired/deleted lists and retries object deletion for replaced/removed QRs. A stopped scheduler does not extend page/image access, but does allow stored data to accumulate.
- Photos and QR codes use the configured media provider. The production R2 cutover and rollback requirements are documented below. New lists allow 10 anonymous or 20 account-owned items and three QR images per cash gift, plus at most three pending uploads per list. Existing larger lists retain their gifts. Apply ingress/global storage controls for an anonymous public launch.
- The CI matrix runs wishlist launch gates in false mode and the retained event HTTP/browser suite in true mode. Local browser tests can use installed Chrome with `PLAYWRIGHT_CHANNEL=chrome`; CI installs bundled Chromium. Build and runtime must use matching feature configuration.
- Publish operator identity, contact details and terms, configure the production origin/backend/scheduler and complete the existing device, load and independent-review gates before public deployment. No public deployment is performed by this code change.

## Optional wishlist accounts

Account linking requires `202612070002_wishlist_accounts.sql`. It replaces the old four-argument creation RPC with a compatible optional owner argument, adds account ownership and enforces 10/20 item limits under the existing list-row lock. Historical lists over their new cap remain readable and editable. Do not delete gifts to enforce the new limits. The current color-customization build also requires `202612070003_wishlist_themes.sql`, which adds the defaulted palette column, includes it in the safe view and adds a service-only revision-checked write. Apply both before deploying the current application.

Use [Google sign-in setup](GOOGLE_SIGN_IN.md) for provider credentials, redirect allowlists and acceptance checks. Google is the only account sign-in. Email/password, email-code login, password recovery and legacy callback actions are removed. The hosted Email provider is disabled. Supabase manages Google identity verification and PKCE. Keep signup enabled for new Google users. Local disposable tests retain email/password SDK session provisioning only; no production test route or password UI exists.

`DATA_ENCRYPTION_KEY` is required for the encrypted pending-email cookie. The pending claim capability and session are HTTP-only, SameSite=Lax and Secure in production. Redact cookies and OTP request bodies from logs. Rate limits apply to sending and verifying codes by trusted client IP and keyed email digest. Configure the trusted proxy correctly before launch; the local fallback is one shared bucket. Configure provider rate limits and mail delivery monitoring for the expected volume.

Linking requires a verified active account and the list's private editing capability. It does not change public URLs, media, QR codes or expiry. Once linked, all application mutations require the account owner. Export includes only that account's saved lists; no management hashes are exported. Deletion requests hide saved lists and images immediately; cancellation restores only unexpired lists. Account purging cascades list deletion and records wishlist tombstones before orphaned images are cleaned by the job. Anonymous lists remain separate from account deletion.

Run `e2e/wishlist-account.spec.ts` only against disposable local Supabase with Mailpit at port 54324. It sends synthetic `example.test` emails locally and cleans its own mail, accounts, lists and media. It never uses real recipients. Existing browser tests still cover anonymous creation and cash payment QR uploads. Production SMTP and physical-device acceptance remain deployment work.

## Public search and sharing metadata

Keep `SEARCH_INDEXING=false` on local and staging deployments. At public launch, set a real HTTPS `APP_ORIGIN` and explicitly enable `SEARCH_INDEXING=true`. The origin must contain no path, credentials, query or fragment. Only `/` and the editorial `/guides` pages are eligible for indexing and the sitemap. Creation, private editing, public personal wishlists, accounts and deferred features retain `noindex`. Do not remove the root default to enable marketing pages.

`/robots.txt` allows crawling so engines can read each page's `noindex` directive. This is not access control. Private editing URLs must never be published or added to a sitemap. The social image is generic and contains no wishlist, recipient, account, QR or editing-credential data. Shared wishlist metadata uses the public title and URL only. Social-platform caching/import must be tested after the real domain is configured.

Set the real `SITE_OPERATOR_NAME` and valid `PRIVACY_CONTACT_EMAIL` before launch. Until both are supplied, privacy copy clearly identifies the development state. Final terms, deployment checks and the existing release gates remain required. Confirm the production sitemap contains only the intended marketing URLs and submit that sitemap in Search Console; ranking and traffic are not verified by local tests.

## Security maintenance, 8 December 2026

Apply `202612080001_wishlist_delete_revision.sql` with this app release. It replaces the one-argument deletion RPC with a revision-checked signature. Drain in-flight writes during the migration/deploy window; an older app calling the removed signature fails closed. Do not restore the legacy deletion function. This migration has been applied to the local development database only.

The image optimizer now accepts only bundled static artwork. Continue serving uploaded photos and payment QRs directly through their visibility-checked API routes. If an older build was deployed, purge any cached optimized `/api/*` images at the application/CDN before reopening traffic. A visitor's previously saved download cannot be revoked.

Google sign-in is limited to 20 starts per ten minutes per trusted IP. Wishlist account claiming is independently rate limited and validates ownership on the server. `supabase/config.toml` remains a disposable development configuration; do not push it wholesale over hosted provider settings.

CI now generates local backend configuration before building, then uses the production build for browser checks in both feature modes. `PLAYWRIGHT_PRODUCTION=1` selects this mode; supply an HTTPS `APP_ORIGIN` when testing a production build. Its synthetic forwarded-IP trust is appropriate only for the isolated loopback test server. A hosted CI run and real ingress verification remain outstanding.

## Public wishlist appearance and amount visibility

Deploy migrations through `202612080003_wishlist_amount_visibility.sql` before this app version. Existing lists retain their palette and default to Gift wrap, Gallery, visible product prices and visible cash goals. `set_free_wishlist_appearance` accepts only bounded style IDs and boolean visibility settings through service-only functions. The public read replaces hidden amounts with null; owner reads retain them. Do not replace the public read with the internal `free_wishlist_view`, which contains private editing values. Account exports include all appearance settings. Existing image storage and maintenance paths are unchanged.

## Current hosted setup, 9 December 2026

The production project is `wishfully-production`, reference `xippfqswsrnwqmyaxfiz`, in Singapore on the Free plan. All 27 migrations through the amount-visibility migration are applied. The Supabase CLI in this checkout is linked to that project. Use explicit local targets for development/test operations; never run reset or disposable fixtures against the linked project. Do not push the development `supabase/config.toml` to hosted Auth.

Private `.env.production.setup` contains the hosted backend URL/keys and distinct application encryption/cron secrets. It is ignored, mode 0600 and deliberately not a Next.js automatic environment filename. Preserve its encryption key. The running development server still uses `.env.local` and the local database. These values are now configured in the Railway web service; only the publishable key and backend URL may be public.

`wishfully.me` is registered at Spaceship and is the canonical HTTPS origin. Both Railway services and the private production configuration use `APP_ORIGIN=https://wishfully.me`. The web service also sets `LEGACY_APP_HOST=wishfully-web-production.up.railway.app`: GET/HEAD navigation on that exact host redirects to the new origin with its path and query, while other methods return 421 rather than replaying credentials or form submissions. Internal health checks and local development are unchanged. Login cookies are host-only; existing preview sessions require a new sign-in on the custom domain.

Spaceship's nameservers remain `launch1.spaceship.net` and `launch2.spaceship.net`. The apex CNAME is `5gik0zxg.up.railway.app`; Spaceship flattens this to A responses. The `_railway-verify` TXT record contains the value displayed by this service's Railway DNS panel. Both records use 30-minute TTLs. Railway attaches `wishfully.me` to port 3000 and manages its valid TLS certificate. Only the apex is configured; `www.wishfully.me` is not configured. The trial permits one custom domain, so do not add another hostname or upgrade billing implicitly.

Supabase's Site URL is `https://wishfully.me`, with exactly `/auth/google/callback` and `/auth/callback` on that origin allowlisted. Google's authorized JavaScript origin, homepage and privacy link use this domain. The production Google callback remains `https://xippfqswsrnwqmyaxfiz.supabase.co/auth/v1/callback`; it changes only if the Supabase Auth domain changes. Repeat live sign-in tests after any domain migration. Finish recovery email, operator details and the other deployment gates above. Invitation, Premium, affiliate and search-indexing flags remain off.

Hosted Email sign-in was disabled on 11 December 2026. Magic-link/email-OTP login remains disabled; Google remains enabled in hosted Supabase and Railway. The separate **Wishfully Production** Google project (`green-reporter-392023`) is External / In production with basic identity scopes. Its client secret lives in Supabase provider settings, not Railway or source. Existing sessions and account records were preserved. See GOOGLE_SIGN_IN.md for verification evidence and remaining acceptance checks.

## Railway trial preview, 8–9 December 2026

Project `wishfully-production` (`059a1573-372f-4ffa-a2ca-f7c3c5d35e1b`) uses the existing personal workspace trial. No paid plan or payment method was added. The trial starts with $5 credit or 30 days, whichever is exhausted first; it is not permanent free hosting. The source was uploaded by the approved CLI. There is no linked GitHub repository or hosted CI run yet.

The `production` environment has two services in Singapore (`asia-southeast1-eqsg3a`):

- `wishfully-web` (`1d8d7bb9-746d-4de5-873a-db803ecc9613`): one replica, root Dockerfile, port 3000, startup health check `/`, restart on failure up to ten times. No volume or TCP proxy. `https://wishfully.me` is the application origin; the generated HTTPS hostname remains attached for old-link redirects. `/api/health` remains authenticated and is not Railway's startup probe.
- `wishfully-maintenance` (`17fef725-1899-4d56-91f4-a6be07c0928b`): Dockerfile in `deploy/maintenance`, schedule `*/5 * * * *` in UTC, no public domain, no restart loop. Only `APP_ORIGIN` and `CRON_SECRET` are configured. It authenticates a POST to `/api/jobs`, checks the protected heartbeat, and exits. A shared 90-second timeout bounds both requests; redirects are refused to prevent forwarding the credential elsewhere. Failures produce a generic message without response bodies or secrets. Railway may start cron runs a few minutes late; this is not an exact clock guarantee.

The runtime image includes `public` and `.next/static`, runs as `node`, and receives server secrets only at runtime. Docker build arguments contain only the public Supabase URL/key and event feature flag. `.dockerignore` and `.railwayignore` exclude environment files at every depth, local databases/config state, dependencies, test output and design evidence.

`TRUST_PROXY=true` was enabled after a live test: a normal request and two requests with different forged `X-Forwarded-For` values advanced the same rate bucket by three, without creating buckets for the supplied addresses or fallback identity. A repeat test on 11 December covered a baseline plus five forged-header variants and confirmed one shared bucket. After reaching the endpoint limit, six additional requests rotating forged headers all returned HTTP 429. This is scoped to Railway's public HTTP edge. Keep TCP proxies off and allow only trusted services in this environment; retest after changing the ingress. See Railway's [public networking specifications](https://docs.railway.com/networking/public-networking/specs-and-limits) and [proxy-header guidance](https://station.railway.com/questions/railway-https-ingress-stable-proxy-cid-a5975383).

Redeploy from this repository after checks:

```sh
railway up . --path-as-root --service wishfully-web --environment production --detach
railway up deploy/maintenance --path-as-root --service wishfully-maintenance --environment production --detach
```

Verify the CLI is linked to the project above before either upload. Configure secrets with `railway variable set KEY --stdin`; do not put secret values in shell arguments, logs or build arguments. Keep service settings in the dashboard: new services cannot adopt the deprecated `railway.toml`/`railway.json` format. For the cron semantics, see [Railway Cron Jobs](https://docs.railway.com/cron-jobs). `npm run test:maintenance` checks authentication, bounded requests, configuration rejection and failure/heartbeat handling, and is included in `npm run check`.

Monitor the protected health endpoint and Railway's Cron Runs view. Automated encrypted database/media backups and GitHub failure alerts are documented in [automated backups](AUTOMATED_BACKUPS.md), including retention, recovery keys and verification evidence. A spending policy for after the trial and reverse-proxy log redaction still require an adopted operational setup. Do not share private editing links or raw HTTP logs as support evidence.

## Six public wishlist designs, 10 December 2026

Apply `202612100002_public_wishlist_designs.sql` before deploying the six-design chooser. It expands the existing cover check constraint with `keepsake`, `journal` and `evening`; no rows, credentials, revisions, prices, expiration dates or privileges are changed. The existing `gifts`, `hearts` and `minimal` IDs remain stable and render as Unwrapped, With love and The wish edit. Existing appearance RPCs still authorize and serialize every save.

A previous build's editor does not understand the three newly saved IDs. For a rollback, retain this compatible design registry/renderer or plan an explicit conversion of affected choices before running that older editor. Do not remove the expanded constraint while newer choices exist. There are no new environment variables, external assets, paid services or dependencies.

## Free-account design access

Apply `202612100003_account_designs.sql` before deploying the account-design chooser. Existing anonymous exclusive covers are grandfathered only while retained. Membership for new exclusive public choices comes from `owner_id` under the row lock, never a form flag. No rows or expiry values are rewritten by the migration.

The native `@napi-rs/canvas` dependency is pinned. Railway’s Linux build installs its platform binary; the standalone output traces bundled Story fonts. Keep the Noto Emoji OFL license with its font. Sample thumbnails live in `public/brand/story-thumbnails`; regenerate using `GENERATE_STORY_THUMBNAILS=1 npx vitest run tests/story-export.test.ts` only when designs/fonts change. That explicit mode uses generic sample text and the homepage QR, never a real wishlist.

`POST /api/wishlist-story/[slug]` requires an active signed-in account, exact origin and JSON content type. It limits requests by client and verified account, bounds the body to 4 KiB and allows at most three concurrent native renders per web process. Personal PNGs are returned directly, never stored. Free designs remain client-rendered. Monitor native render latency and rate-limit responses as adoption grows. Invalid/expired/deleted/draft wishlist exports remain unavailable. Do not place a public CDN cache in front of this route.

## One account-free design per surface, 10 December 2026

Apply `202612100005_single_account_free_design.sql` before deploying this policy. It changes the new-list cover default to `minimal` and restricts both appearance setter overloads to that cover for anonymous owners. Existing rows are not rewritten. An existing exclusive cover remains publicly visible; subsequent appearance saves require an account or switching to the account-free design. Membership is still checked under the wishlist row lock, with unchanged capability, revision and lifecycle checks.

Soft fold (`soft-arch`) is the sole client-rendered Story layout. Make a wish (`poster`) and The wish edit (`edit`) move into the server-rendered illustrated collection; generic thumbnails for those two designs are bundled in all six palettes. Authenticated exports, rate limits and private/no-store handling stay in place. Anonymous palette, label, link and QR options remain available.

## Custom wishlist links

Apply `202612100006_custom_wishlist_links.sql` before deploying the custom-link editor/routes. It adds a protected link-name table and service-only claim/read functions, and extends the existing wishlist projection with an optional custom slug. It does not rewrite existing wishlist slugs, gifts, publication times or expiry. Root page names are reserved in both domain validation and the SQL function; the unit check rejects additions of an unreserved top-level app route. Reserve future routes before allowing users to claim conflicting names.

One custom link is permanent for its wishlist. On wishlist deletion, its name remains with a null wishlist reference; never reassign retired names. Include `free_wishlist_links` when restoring the public schema and reconcile the latest claimed-name table before reopening writers after an older restore. Existing public-schema backups already include this table. Public reads keep the existing draft, moderation, account and expiry boundaries. Both old URL/QR destinations and the new path must be checked after deployment. Maintenance uses the same expiry cleanup and needs no new schedule.

## Cloudflare R2 media storage

The private Standard-class bucket `wishfully-media` uses an APAC placement hint. The `wishfully-media` Worker has the only R2 binding. Keep public bucket access and the bucket's development URL disabled. The Worker endpoint is `https://wishfully-media.astherlouie-cabardo.workers.dev`. Bundled artwork, fonts, homepage social artwork and generated downloadable Story cards remain part of the app; R2 stores user-uploaded media.

Server settings on Railway's `wishfully-web` service:

- `MEDIA_STORAGE_PROVIDER=r2` selects R2. The default is `supabase` for local development. Invalid R2 configuration fails closed; there is no automatic provider fallback.
- `R2_MEDIA_ORIGIN` is the exact HTTPS Worker origin, without path/query/user information. CSP permits this origin only.
- `R2_MEDIA_TOKEN` is an independent random 32-byte hex secret matching the Worker's `MEDIA_TOKEN`. It authorizes private object operations.
- `R2_AUTHORIZATION_SECRET` is a different random 32-byte hex secret matching the Worker's `AUTHORIZATION_SECRET`. It authorizes the read-only public-image lookup, never media writes.
- Worker `APP_ORIGIN=https://wishfully.me`. Do not set local test variables in production. Supabase credentials are never deployed to Cloudflare.

Use the pinned `npm run media:deploy` with the intended Cloudflare account. Set secrets using Wrangler's secret input/file facilities, not shell arguments. The committed configuration stays on Workers Free with its default CPU limit; it does not subscribe to a paid plan. Workers Free has a daily request ceiling, so monitor peak-day traffic before promoting a campaign. R2 storage and request allowances are account-wide. Other apps consume the same allowances. Billing alerts are not hard storage spending caps.

`GET /api/wishlist-image/:id` redirects ordinary public image reads to the Worker. Before each image response, the Worker calls the authenticated `/api/wishlist-image/authorize` route. The existing `read_free_wishlist_image` database projection checks publication, expiry, moderation, current attachment and account deletion. A callback failure withholds the image. All personal image responses are private/no-store, so there is no CDN cache that outlives deletion or expiry. The Worker never follows callback redirects.

The private `/objects/...` API accepts only the two known media namespaces and generated WebP paths, bounded uploads, authenticated reads and deletions. Conditional writes refuse replacement of an existing key. Owner-only previews still use the existing verified POST route through Railway. Payment QR PNG downloads still pass through the app and Sharp to preserve exact pixels. Hidden invitation media remains subject to its original host/invite checks. These paths and uploads still consume some Railway bandwidth; ordinary public image payloads are delivered by Cloudflare.

### Cutover and rollback

Before switching a populated deployment, stop writers and scheduled cleanup, take an encrypted application/media backup, copy the existing manifest objects into the other provider, and compare SHA-256 hashes and lengths. Keep both namespace prefixes and paths unchanged. Recheck the manifest before selecting the new provider. Never point a nonempty manifest at an empty bucket. During the initial Wishfully cutover, both source buckets and media manifests were verified empty after the user-requested reset. Recheck immediately before and after rollout for uploads made during deployment.

Do not toggle back to Supabase once R2 has accepted new uploads without a verified reverse copy under a read-only window. Do not remove source copies until successful verification and the adopted backup retention policy permit it. Use the configured R2 variables for `scripts/backup.mjs` and `scripts/restore-media.mjs`. The archive format, checksums, deletion-ledger replay and conflict refusal remain unchanged. The maintenance service only invokes the protected app job; the web service performs R2 cleanup. A failed deletion keeps its database manifest for retry.

### Local verification

`npm run test:media` starts temporary loopback workerd/R2 servers and deletes its own local state. It verifies protected writes, conflict refusal, per-view public authorization, private access denial, byte-exact recovery and repeated deletion. CI runs it for both launch modes. Unit coverage tests malformed/oversized input, separate secret roles and fail-closed configuration.

The existing production-browser creator flow can also run against a local Wrangler Worker. HTTP R2 is permitted only with `TEST_DATABASE_IS_DISPOSABLE=1`, the exact default local Supabase origin and a `127.0.0.1` Worker. The Worker's optional `AUTHORIZATION_ORIGIN` can point to the local HTTP app behind the HTTPS test proxy while `APP_ORIGIN` stays the browser's HTTPS origin. `LOCAL_TESTING=true` enables only loopback HTTP. Never reuse local test secrets in production.

## Credential and session incident procedure

1. Record incident time, affected component and redacted request IDs. Do not paste bearer links, cookies, OAuth codes or environment values into an issue or notification.
2. Restrict the affected public feature or service at the hosting boundary while preserving the database and media. Disable a scheduled job only when that job is implicated. Do not delete backups as containment.
3. Revoke affected Supabase sessions, invalidate compromised guest credentials and review account ownership changes. A legacy editing URL is a bearer credential even when it appears in an HTTP access log.
4. Rotate the compromised credential in its issuing provider, update each consuming service, deploy, verify authorized access and rejected old credentials, then retire the old credential. R2 Worker, backup, cron and provider credentials have different consumers; inventory them before rotation. A Supabase signing-key change may invalidate every session.
5. Do not blindly replace application data-encryption keys. Existing ciphertext and retained backups require the correct historical key or a tested migration. Keep old decryption material until retention and migration requirements are satisfied.
6. Restore into an isolated target first, verify the backup manifest and media hashes, replay the deletion ledger, run permission and expiry checks, and only then authorize production recovery. Use the documented recovery drill rather than restoring an unchecked archive over production.
7. Verify health alerts and scheduled maintenance, record the fix and remaining scope, and have the named operator assess affected-user notification requirements.

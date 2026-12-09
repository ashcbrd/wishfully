# Wishfully security tests and code cleanup

8 December 2026. Local review of `codex/celebration-reference`, including its existing uncommitted work. No public deployment or production data was used.

## Result

Two reproducible Medium issues were fixed: optimized images bypassed subsequent visibility changes, and a deletion authorized before account linking could complete after linking. One Low hardening gap in password authentication was also addressed. No unresolved Critical or High issue was identified within this review's scope. That does not establish absence of vulnerabilities or complete the project's independent security review.

The current design, 10/20 item allowances, cash gifts, Story designs and hidden invitation/Premium scope are preserved. The new deletion migration is applied locally. Deploy it with the matching application build.

## Medium findings, fixed

### SEC-001: Image optimization retained revoked media

- **Rule:** NEXT-CACHE-001, NEXT-FILES-001.
- **Location:** [next.config.ts:5](/Users/ashcbrd/Documents/Codex/2026-11-30/do/outputs/wishlist-app/next.config.ts:5), protecting [wishlist image delivery](/Users/ashcbrd/Documents/Codex/2026-11-30/do/outputs/wishlist-app/src/app/api/wishlist-image/[id]/route.ts:13).
- **Evidence:** The previous configuration had no `images.localPatterns`. A disposable uploaded image returned 200 through `/_next/image`. After blocking its parent wishlist, its direct API returned 404, but the optimized URL still returned 200 with `x-nextjs-cache: HIT`. The installed optimizer caches beyond an upstream `no-store` response.
- **Impact:** Someone who previously obtained a photo or payment-QR URL could continue retrieving an optimized copy after the app withdrew access. This requires knowing the media URL; it does not disclose unknown editing credentials.
- **Fix:** Allow optimization only for bundled `/artwork/**`, `/brand/**`, `/hero/**` and `/samples/**` paths, with empty query strings. Dynamic image/QR routes remain directly served with live visibility checks and no-store headers.
- **Verification:** [Browser regression](/Users/ashcbrd/Documents/Codex/2026-11-30/do/outputs/wishlist-app/e2e/security.spec.ts:110) checks valid artwork, rejected API/remote optimization, direct media availability before blocking and refusal afterward. It passed in desktop/mobile Chrome in both release modes.
- **Deployment mitigation:** If an earlier build was ever deployed, purge cached optimized API images at the app/CDN before reopening traffic. Previously downloaded files cannot be recalled. The app-side reproduction is confirmed; the production CDN configuration was not inspected.

### SEC-002: In-flight anonymous deletion could outlive account linking

- **Rule:** NEXT-AUTH-001; authorization must remain valid when the mutation commits.
- **Location:** [deletion action](/Users/ashcbrd/Documents/Codex/2026-11-30/do/outputs/wishlist-app/src/app/wishlists/actions.ts:324) and [revision-checked SQL migration](/Users/ashcbrd/Documents/Codex/2026-11-30/do/outputs/wishlist-app/supabase/migrations/202612080001_wishlist_delete_revision.sql:3).
- **Evidence:** The previous deletion RPC called `lock_free_wishlist(credential,null)`. A local probe read an anonymous list at revision 3, claimed it to a verified account, then successfully used the earlier deletion signature. Other edits already carried a revision that linking invalidated.
- **Impact:** A holder of the private anonymous editing capability could start a deletion before linking and have it commit after the account had taken ownership. This is a narrow transition race, not unrestricted public deletion: the app's initial authorization and the service-only SQL grants still applied.
- **Fix:** Pass the revision read during server authorization into the transaction. The replacement RPC requires a positive revision and uses the existing row lock. Linking advances the revision, so stale deletion loses. Removed the old RPC signature and its duplicated tombstone insert; the existing deletion trigger remains authoritative.
- **Verification:** [Account transition regression](/Users/ashcbrd/Documents/Codex/2026-11-30/do/outputs/wishlist-app/tests/wishlist_accounts.py:47) rejects deletion with the pre-claim revision. The database suite also verifies invalid/missing revisions, wrong credentials, restricted roles and successful current-revision deletion. Browser creation/deletion and account-linking flows passed.
- **Deployment mitigation:** Apply `202612080001_wishlist_delete_revision.sql` with this build during a drained write window. Old app calls fail closed against the removed signature. No production migration was performed.

## Low finding, fixed

### SEC-003: Password actions lacked application-level throttling

- **Rule:** NEXT-DOS-001, NEXT-INPUT-001.
- **Location:** [password login/signup](/Users/ashcbrd/Documents/Codex/2026-11-30/do/outputs/wishlist-app/src/app/actions.ts:19), [password reset/change](/Users/ashcbrd/Documents/Codex/2026-11-30/do/outputs/wishlist-app/src/app/auth/actions.ts:8), [shared input schemas](/Users/ashcbrd/Documents/Codex/2026-11-30/do/outputs/wishlist-app/src/domain/auth.ts:3).
- **Evidence:** These actions called Supabase Auth without the database-backed application limiter used by wishlist email-code sign-in. Passwords also lacked an application upper bound. Supabase already has provider rate limits, so this was an additional protection gap, not proof of unlimited password guessing.
- **Impact:** Repeated requests could consume provider quota and server work without being bounded at the application's client-IP boundary.
- **Fix:** Add shared limiter calls before provider access: 30 password login attempts per ten minutes, five signup/reset requests per hour each and ten password changes per hour. Validate and normalize email consistently, bound passwords at 1,024 characters without trimming them, and retain the 12-character minimum for new passwords. Email-code sign-in reuses the email schema while retaining its existing limits.
- **Verification:** [Action tests](/Users/ashcbrd/Documents/Codex/2026-11-30/do/outputs/wishlist-app/tests/auth-actions.test.ts:49) prove throttled or invalid requests do not reach Auth, password whitespace survives, error details stay generic and password changes require a verified session. The retained invitation/password-login browser flow passed on desktop/mobile.
- **Deployment mitigation:** Configure provider limits and trusted ingress separately. `TRUST_PROXY=true` is safe only when the edge overwrites forwarded-IP headers. Production ingress was not available to validate.

## Security tests

| Check                               | Observed result                                                                                                                                                                                                                            |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Unit suite                          | 40 passed in 14 files, including authentication, encryption tampering, unsafe URLs, SVG/corrupt/oversized uploads and a 25-million-pixel compressed image                                                                                  |
| Backup integrity                    | 3 passed, including corruption, traversal and symlink rejection                                                                                                                                                                            |
| PostgreSQL suite                    | All 13 reported groups passed: RLS/column grants, cross-owner access, private projections, competing account claims, atomic quotas, the new deletion check, lifecycle/media isolation, reservations, payment replay and outbox concurrency |
| Wishlist launch production browsers | 24 passed; 2 invitation-only scenarios deliberately skipped                                                                                                                                                                                |
| Events-enabled production browsers  | 4 passed: retained password-login/reservation flow and security scenario on both desktop/mobile Chrome                                                                                                                                     |
| Production HTTP                     | Both launch and events suites passed, including feature gates, export privacy, QR/media expiry, authenticated maintenance and headers                                                                                                      |
| Dependency scan                     | `npm audit` reported 0 known vulnerabilities at scan time                                                                                                                                                                                  |
| Source secret scan                  | Gitleaks reported no leaks within its configured scope                                                                                                                                                                                     |
| Browser/public asset secret scan    | 28 text assets checked against the three configured server secret values; none were present                                                                                                                                                |
| Source quality                      | TypeScript, lint, architecture/custom-control guards, unused-code/dependency and duplicate checks passed; duplicate scan reported 0 clones at the repository's configured threshold                                                        |
| Builds                              | Production builds passed for both feature modes; final build restored wishlist-only mode                                                                                                                                                   |

The new browser test renders stored HTML-like strings as text, checks that private credentials are absent from public output, verifies per-request CSP nonces and rejects unauthenticated exports/maintenance. It captures a valid update without executing it, submits the identical body with a forged Origin and verifies rejection plus unchanged data, then confirms that the correct Origin succeeds.

Tests used isolated synthetic fixtures on the local backend. Before/after ID snapshots matched for wishlists, image manifests, wishlist deletion records, events and Auth users. Local maintenance tests also exercise housekeeping metadata. No third-party target was attacked, no live payment was made and no production mail was sent. Mobile coverage is Chrome emulation, not a physical phone.

## Code cleanup

- Consolidated wishlist name/message validation feedback and email/password validation into domain helpers.
- Removed the obsolete deletion RPC and duplicated deletion-ledger insertion in its replacement. Historical migrations remain intact.
- Updated security/operations documentation to describe current account linking and 10/20 limits.
- Added a loopback-only configurable HTTP test origin so production probes can use a separate local port.
- Changed CI to create backend configuration before the build and run browser checks against production output. Both feature modes remain in the matrix. Hosted CI itself has not been run here.

## Remaining deployment verification

Production TLS/ingress, forwarded-header handling, provider authentication settings, email delivery, storage/edge quotas, log redaction, scheduler reliability, restore procedures and load behavior still need testing on the selected infrastructure. The local Supabase configuration is intentionally for development and must not be copied unchanged to production. Physical Safari/Android and in-app browsers, external provider acceptance and the independent ASVS review remain outside this local pass.

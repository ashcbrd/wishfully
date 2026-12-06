# Verification evidence

This records checks executed against the delivered local source. It is not a production release approval or a claim that every feature has end-to-end coverage.

## Account-free wishlist verification, 5 December 2026

- Migration `202612050001_free_wishlists.sql` applied to the existing local backend. Existing event/invitation migrations and data were preserved.
- Source checks and production build passed: strict types, zero-warning lint, import boundaries, Knip, zero clones at the configured application-source threshold, 16 unit tests across seven files and three backup-integrity tests. Formatting and secret scanning also passed.
- The full PostgreSQL suite passed, including all existing event, invitation, RSVP, reservation, Premium, seating and lifecycle assertions. New checks covered service-only table/RPC permissions, wrong editing credentials, cross-list item/image denial, stale revisions, creation retry deduplication, expiry not extending on edits, moderation, deletion and tombstones. Forty competing gift additions left exactly 30 gifts, including the initial item. Standalone item IDs could not be reserved through the existing reservation RPC.
- The production HTTP suite passed using local Supabase and the documented HTTPS test-origin override. Public output excluded editing credentials and hashes, contained no guest mutation form, and retained no-store/no-referrer headers. Private-editor isolation, QR attachment, pending/ready image visibility, request-time expiry and authenticated scheduled storage cleanup passed. Existing event exports, QR/calendar, disabled checkout and maintenance checks also passed.
- The expanded local recovery drill passed for both image buckets. A scoped database archive restored into a separate empty database and passed the DB regression suite. Current deletion-ledger replay remained idempotent; deleted event/account/wishlist photos stayed excluded; retained photos restored byte-exactly; mismatched existing objects were refused. This exposed and fixed a missing `pgcrypto` extension entry in the scoped backup, required by the existing invitation-slug default.
- The signed-out Chrome walkthrough created a list, added three gifts, edited price/notes, returned through the same-browser editing link, and opened the public page. Copy link produced the public URL, not the private editor URL. PNG QR download completed; Apple's Vision decoder independently confirmed it encoded the local public URL.
- The public page displayed seeded product-photo fixtures and zero forms. The public page had no horizontal overflow at 390 and 320 CSS pixels; creation and editing pages fit 390 pixels. Screenshots are `design-proof/free-wishlist-desktop.jpg` and `design-proof/free-wishlist-mobile.jpg`. These are development-browser checks, not physical-device certification.
- Chrome's extension blocked the browser file-picker test because file-URL access is disabled. Photo decoding/metadata stripping/size limits, SQL photo ownership and ready-state transitions, HTTP delivery/expiry and storage cleanup were tested separately. Visual-review photos were seeded through the local fixture setup, not uploaded through the blocked browser flow.
- A separate desktop/mobile Playwright scenario was authored for account-free creation, photo upload, cookie-based continuation, signed-out public access, QR and deletion. It was not executed in this increment. Hosted CI, physical-device/accessibility checks and the existing provider/deployment/independent-review gates remain open.

## Design integration verification, 3 December 2026

- `npm run check` passed on the final application source: strict type checking, zero-warning lint, import boundaries, unused-code/dependency scan, duplicate scan, 12 unit tests, two backup-integrity tests and production build.
- The real PostgreSQL suite passed after migration `202612030001_invitation_views.sql`, including existing authorization/concurrency/lifecycle coverage and new assertions for independent invitation slugs, no gift data/full-link leakage, denied direct client RPC access, inability to reserve through the invitation-only slug, shared RSVP deduplication, household access and revocation.
- The production HTTP suite passed with local Supabase and the documented `APP_ORIGIN=https://example.test` test-origin override. It additionally verified invitation-only HTML omits gifts/full slug/private credentials, changing to the wishlist route does not reveal gifts, and invitation-only calendar/QR responses work. This override is for verification, not a deployable public origin.
- `npm run secrets` passed with no detected leaks.
- The production browser walkthrough covered the real draft, sign-in, event save, gift creation, publication, signed-out RSVP, reservation ownership and cancellation flows, plus homepage/sample interactions and mobile layouts. See `HOMEPAGE_DESIGN.md` for exact scope, screenshot paths and limitations.
- Photo upload through Chrome was not completed because the extension lacks file-URL access. The authored multi-context Playwright suite was updated for the new labels but was not executed in this increment. Physical-device, screen-reader, provider and independent security review gates remain open.

## Executed and passed

- `npm run check`: strict TypeScript, zero-warning ESLint, import boundaries, unused-code/dependency checks, duplicate detection, 12 domain/security tests across five files, two backup-integrity tests, and the Next.js production build.
- Duplicate detection found zero clones at the configured 100-token/eight-line threshold in application source. Short framework wrappers and migration history are outside that claim.
- The 12 domain/security tests cover validation, affiliate-domain safeguards, calendar injection/line handling, verified payment amounts/references/timestamps, and credential encryption/tampering.
- A fresh disposable local Supabase database accepted migrations 001–018; migration 019 was then applied successfully. The full database suite passed against that final schema.
- Database evidence covers host isolation, denied entitlement injection and secret-column access, immutable publication clocks, stale edits, invite-only access/revocation, RSVP capacity and retries, payment creation/settlement/replay, co-host permissions, seating capacity and revisions, outbox leases/cancellation, guest-session expiry, Manila month-end dates, deletion/restore and retention cleanup.
- Fifty competing gift claims against one available unit produced exactly one successful reservation. Ownership, retry, purchase correction, cancellation, release/reclaim and management-link rotation assertions passed.
- `TEST_DATABASE_IS_DISPOSABLE=1 npm run test:http` passed against the production build and real local Supabase Auth: sign-in, authenticator enrollment/challenge/verification to AAL2, authenticated export, guest export denial, private-data exclusion from public output, CSP/no-store/referrer headers, PNG QR, calendar download, disabled checkout, maintenance authorization and health.
- A manual browser walkthrough completed draft preview → login → restored draft → saved event → added gift → publication → logout → guest RSVP → reservation → private management → purchase report → correction → cancellation → restored availability. It identified and verified fixes for authenticated draft insertion and keeping the private management link visible after the last gift unit is reserved.
- The local recovery drill passed: scoped database archive restored into a separate empty database; the database regression suite passed against that restored copy. Separately, the local Storage/Auth drill verified repeatable deletion-ledger replay, deleted-object exclusion, exact media recovery, idempotent retries and refusal to overwrite mismatched destination content. It does not test a managed-cloud migration or real disaster response.
- Two backup-integrity tests passed, covering corruption, missing/duplicate entries, path traversal and symlink refusal.
- A second manual browser check created a Premium table, moved it with arrow keys, saved and reloaded the coordinates, then saved at a 390-pixel viewport. The observed page width matched the viewport without horizontal overflow. This was a disposable Premium fixture; it did not activate payment or certify physical-device behavior.
- Playwright test discovery lists both desktop and mobile projects. Explicit host/guest browser contexts now inherit the configured device settings; discovery alone is not browser-suite execution.
- Gitleaks found no source secrets within its configured scope. The local environment file, dependencies and generated output are excluded; these are also excluded from the source archive.
- `npm audit --audit-level=high` reported zero known dependency vulnerabilities at the time of the check. This does not establish absence of vulnerabilities.

## Present but not executed as release gates

- The authored Playwright desktop/mobile Chromium multi-context suite and hosted CI workflow have not been run in this delivery. The manual walkthrough above is separate evidence.
- Live email delivery, recovery emails, reminder delivery and receipts require real sender credentials and domain configuration.
- Maya sandbox/merchant acceptance, actual enabled payment methods, uncertain-checkout reconciliation and refund/void outcomes require provider setup and external testing. Payment and affiliate features remain disabled by default.
- Physical iPhone/Android/messaging-browser checks, complete screen-reader/accessibility coverage, staging load tests and independent ASVS Level 2 assessment remain pending.
- The local recovery drill does not replace backup/media restoration, deletion-ledger replay, monitoring, alert routing and incident recovery exercises on the selected deployment infrastructure.

## Reproduce

Follow README.md for local setup. Use a disposable local Supabase project, never a production database:

```sh
npm run format:check
npm run check
npm run secrets
npm audit --audit-level=high
TEST_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres TEST_DATABASE_IS_DISPOSABLE=1 npm run test:db
```

For the HTTP suite, run the built server in a separate terminal. The example origin below is a local test value, not a deployment:

```sh
APP_ORIGIN=https://example.test npm run start
```

Then run `TEST_DATABASE_IS_DISPOSABLE=1 npm run test:http`. Database/HTTP fixtures create synthetic records and clean them up. The source archive contains no local secrets, dependencies or generated build output.

## Non-landing design refinement, 5 December 2026

- `npm run check` passed: TypeScript, zero-warning ESLint, import boundaries, unused-code checks, zero detected clones at the configured threshold, 16 unit tests in seven files, three backup tests and the Next.js production build.
- `npm run format:check` and `npm run secrets` passed. No new dependencies or database migrations were introduced.
- The production HTTP suite passed against local Supabase using the documented test-origin override. Coverage includes private/public wishlist separation, zero guest mutation forms, QR, photo visibility and expiry cleanup, host/guest exports, CSP/cache/referrer policies, calendar downloads, disabled checkout and maintenance authorization.
- Chrome functional checks: signed-out free wishlist creation; gift creation; browser draft preview; host sign-in; event save after regrouping fields; sign-out; invitation-only guest RSVP; opening the private RSVP editing page. Synthetic host, event, RSVP, wishlist and photo fixtures were used.
- Chrome responsive checks: 390px account, dashboard, event editor, draft, recovery, guest invitation, private RSVP editing, public free wishlist and free wishlist editor; 320px sign-in, free wishlist creation and invitation creation. Measured document widths matched the viewport in the reported checks. Mobile sharing navigation reached the QR section.
- Desktop screenshots cover the new photographic creation/sign-in layouts, invitation form/preview and host sharing workspace. Public wishlist and invitation mobile evidence is retained under `docs/design-proof/`.
- Landing component files and all server/domain/action files match the pre-change backup. Shared global defaults used by the landing page are retained; new design rules are scoped to `.app-shell`.

The full authored Playwright suite was not executed for this design increment. Browser photo uploading was not retried; the visual product-photo fixture was created using the local Storage API. Active paid seating workflows, real provider transactions, physical devices, screen readers and independent security review were not newly verified. The database regression suite was not rerun because this increment changes no schema or database logic. Earlier evidence and pending release gates remain as recorded above.

## Wishlist launch and cash gift verification, 7 December 2026

- Applied `202612070001_cash_gifts.sql` locally without resetting existing data. The PostgreSQL suite passed original event/entitlement/privacy checks and new provider-neutral cash fields, explicit visibility acknowledgement, RLS, cross-wishlist and cross-method denial, immutable gift kind, stale writes, concurrent three-method quota, pending/current QR isolation, moderation, expiry and orphan cleanup checks.
- Final Node 24.23.0 `npm run check` passed: strict types, ESLint, import boundaries, custom controls, Knip, no application duplicates, 28 unit tests, three backup-integrity tests and production build. Built with both `NEXT_PUBLIC_ENABLE_EVENTS=false` and `true`.
- Launch HTTP tests passed GET and POST denials for deferred routes, absence of deferred navigation, private maintenance, public/editor isolation, wishlist QR, photo access, expiry and scheduled cleanup. Event-enabled production HTTP tests also passed existing export, privacy, QR/calendar, checkout-off, cron and health checks.
- Installed Chrome was used through `PLAYWRIGHT_CHANNEL=chrome`. Launch mode passed four desktop/mobile scenarios. Event-enabled mode passed four applicable desktop/mobile scenarios, with two launch-only scenarios skipped intentionally. They cover anonymous creation, regular gifts/photos, optional cash goals, Maya plus a custom bank label, public-view acknowledgement, QR upload, lossless PNG download, guest browsing without forms/login, private editing, complete deletion and the preserved draft/login/reservation/privacy flow.
- The first production QR check exposed an incorrect local HTTP `APP_ORIGIN`; rerunning the production server with the documented HTTPS test origin resolved it. Bundled Playwright Chromium was absent locally, so tests used installed Chrome. No app security controls were weakened for either environment issue.
- The security review pass checked action entry-point gates, service-only RPC grants, explicit public DTO fields, image/QR ownership, bounded decoding, no metadata/raw active uploads, no QR URL fetching/execution, no payment-state claims and cleanup ordering. This is self-review, not an independent assessment or a guarantee of no vulnerabilities.
- Final formatting, `git diff --check` and Gitleaks checks passed. Desktop, 390px and 320px visual evidence is saved under `docs/design-proof/`; the payment QR/download controls remain within the viewport.
- `npm audit` identified one low-severity development dependency advisory. Updating only the locked nested minimatch to 11.0.10 resolved it; the final audit reports zero known vulnerabilities. Public provider tests, hosted CI, Safari/physical devices, actual payment-app QR import, production load/recovery and the existing independent-review gate remain pending.

## Copy and SEO implementation, 7 December 2026

- `npm run check` passed with 32 unit tests, three backup tests and the complete static checks/build. Additional tests cover indexing opt-in and invalid origins, editorial-only indexing, private canonical/social exclusion, shared-list noindex and safe action-error disclosure.
- Production builds succeeded with event features both disabled and enabled. Launch HTTP tests and the event-enabled HTTP suite passed. No database schema or RPC logic changed; the PostgreSQL regression suite was not rerun for this copy/metadata increment.
- Desktop/mobile Chrome: six launch scenarios passed and two event scenarios were intentionally skipped. Event mode passed four scenarios and skipped four launch-only cases. Existing account-free item/cash/QR/deletion and invitation/login/reservation/privacy flows passed with the updated accessible labels. New assertions check private/public noindex and absence of private canonical/social URLs.
- With `SEARCH_INDEXING=true` and a test HTTPS origin, inspected the index/follow homepage and guides, individual titles/canonicals/social tags, five editorial sitemap entries and noindex creation/privacy. With indexing disabled, checked noindex marketing/app pages and an empty sitemap. Private pages never enter the sitemap. `/share-image` returns a verified 1200×630 generic PNG without personal details.
- Visual checks covered homepage, creation and guide pages at 1440, 390 and 320 pixels, plus the social preview. Fixed inherited app-card borders that reduced article reading width on mobile. No horizontal overflow was observed. Evidence is under `docs/design-proof/copy-*`.
- The first browser run exhausted the existing disposable local creation-rate bucket (seven attempts with a five-attempt limit). Reset only that local bucket before the repeat; configured limits and production logic were not relaxed. The failure also exposed generic rate-limit feedback, now corrected. A new navigation assertion initially attempted a desktop-only link on mobile; it now checks the visible desktop control and the three-step section in both layouts. Final applicable runs passed.
- Formatting, Gitleaks and diff whitespace checks passed. Public indexing, Search Console, social-platform caches, operator/contact details, legal review, physical-device checks and earlier release gates remain pending. No traffic, keyword-volume, conversion or ranking claims were tested.

## English marketing refinement, 7 December 2026

- Node 24 `npm run check` passed: TypeScript, zero-warning ESLint, server/client boundaries, custom controls, unused-code scanning, zero detected clones, 32 unit tests, three backup tests and a launch-mode production build. An event-enabled production build also passed.
- Installed Chrome passed the two desktop/mobile anonymous wishlist workflows, including item creation, cash methods, real QR upload and pixel-preserving download, private editing and deletion. The four homepage/guide cases passed after scoping a new copy-feedback assertion to the cash-gift group. Its first version matched both the cash-copy status and the existing event-demo status; the app's clipboard operation was already successful. No application control or quota was relaxed.
- The main launch preview opens the Christmas sample. The sample download is a PNG labelled as non-payment, and the clipboard contains only `SAMPLE ONLY. NOT AN ACCOUNT.` No reservations or RSVP controls appear in launch mode. Guides remain reachable; private-page robots and sitemap exclusions continue to pass.
- Reviewed desktop 1440px and phone widths of 390px and 320px. Hero, benefit cards, fact copy, closing, sample controls, creation and Christmas guide fit without horizontal page overflow. The expanded dialog also fits its own width. All four celebration tabs select successfully and their images load. No page errors were observed. Screenshots are saved under `docs/design-proof/marketing-*`.
- Source review found no em dashes or the removed Filipino terms in application copy. Existing artwork/photo assets, font declarations, animation modules and pre-existing CSS rules are unchanged; new styles are scoped to the sample cash controls. No dependencies, database schema, RPCs, credentials or payment integrations changed.
- Final formatting, Gitleaks and diff whitespace checks passed. The local development server was restored with event features and search indexing disabled; its response contains the updated launch copy.
- This increment did not rerun database, HTTP-boundary, event-enabled end-to-end, physical-device, Safari or screen-reader suites. Earlier results remain historical evidence, not new execution. Production conversion, social import and search performance require a real deployment; none is claimed here. All prior external release gates remain open.

## Conversational copy and product clarity, 7 December 2026

- `npm run check` passed with 32 unit tests, three backup tests, TypeScript, ESLint, import boundaries, custom controls, unused-code/duplicate checks and the launch build. After the final headline correction, rebuilt production successfully and ran the four desktop/mobile cases in `e2e/launch.spec.ts`; all passed. The existing headline assertion now expects the explicit wishlist/gift headline. No additional tests were added solely to mirror strings.
- Reviewed 1440px, 390px and 320px layouts for the hero, benefits, steps, facts, occasions, FAQs, closing, creation and cash-gift guide. No horizontal overflow or page errors were observed. The 320px FAQ capture initially clicked during the existing entrance motion; scrolling the question into view and waiting for the entrance before clicking verified the open answer. No motion code was changed. Evidence is saved under `docs/design-proof/conversational-*`.
- Inspected the 1200×630 generic social PNG with the new headline. It includes no personal or payment details. Search descriptions remain descriptive of actual features; private-page indexing controls and the editorial-only sitemap checks pass in the marketing browser suite.
- Source review and a TypeScript syntax-tree comparison confirmed the 14 changed application code files contain text-value changes only. The guide file contains editorial text and paragraph changes. CSS, artwork, animation modules, server actions, data validation and schema are unchanged. Scanning application source found no em dashes or removed Filipino terms. Final formatting, Gitleaks and diff checks passed.
- Database, creator/guest payment workflows, HTTP-boundary and event-enabled suites were not rerun for this text-only revision. Physical devices, Safari, screen readers, live social imports and conversion testing remain outside this local verification. Existing deployment and independent-review gates remain open.

## Guide layout verification, 7 December 2026

- All three guides remain reachable through their original title links. The existing four desktop/mobile marketing cases passed, including guide content, private-page indexing, sitemap and sample controls. Full-row link styling retains one semantic link per article and a visible outline when keyboard-focused; Enter navigation was checked at 1440px, 390px and 320px.
- Visual review confirmed the removal of the repeated pastel cards and checked the article rows, topic labels, intro artwork and creation prompt. Corrected a mobile arrow placement affected by the shared icon display rule, then rebuilt production. Evidence is under `docs/design-proof/editorial-guides-*`.

## Wishlist form verification, 7 December 2026

- Node 24 `npm run check` passed: TypeScript, ESLint, boundaries, custom controls, unused-code scanning, zero detected clones, 32 unit tests, three backup tests and the launch build. Final production build, formatting, Gitleaks and diff checks passed.
- Both desktop/mobile creator workflows passed with the updated forms: creation, item details/photo, cash methods, public-visibility acknowledgement, QR upload and lossless download, saved editing access and deletion. Together with the marketing cases, six applicable browser cases passed; two event-only cases were skipped intentionally. No test or quota was weakened.
- At 1440px, 390px and 320px, checked creation, the populated editor, item fields, cash-method fields and sharing. Empty submission displays custom feedback and focuses the required name field. A separate synthetic fixture verified name editing, item/cash saves and deletion. It was removed after inspection. No page errors or horizontal overflow were observed. A scratch assertion initially matched the framework route announcer as well as the form alert; scoping it to the form verified the actual validation feedback.
- Field-border contrast against the input background is approximately 3.13:1; existing focus styling remains. This targeted check does not establish complete accessibility conformance. Screenshots are under `docs/design-proof/editorial-create-*` and `editorial-editor-*`.
- Landing components, original artwork assets, server actions, data validation, authorization and schema are unchanged. Database, HTTP-boundary, event-enabled browser, physical-device, Safari and full assistive-technology suites were not rerun for this presentation change. Earlier release requirements remain open.

## Hero preview overlap verification, 7 December 2026

- Reproduced the screenshot issue at 1440×900, 1280×720, 390×844 and 320×568: the following section intercepted the lower button hit target. After the CSS correction, the complete action remains above the following section at the sticky handoff and while scrolling forward and back. No horizontal overflow was observed. Proof: `docs/design-proof/hero-preview-scroll-*`.
- Six desktop/mobile cases in `e2e/launch.spec.ts` passed on local Chrome. The new regression checks actual hit targets, mouse activation, keyboard Enter/Escape, dialog return and the static reduced-motion preview. The first reduced-motion assertion retained the earlier scroll offset after reload and placed the button under the fixed header. Centering the static preview before that assertion corrected the test setup; normal-motion coverage was unchanged.
- Node 24 `npm run check` passed: types, lint, boundaries, custom controls, unused/duplicate checks, 32 unit tests, three backup tests and the launch production build.

## Editing-link notice verification, 7 December 2026

- Inspected the plain notice at 1440px, 390px and 320px, verifying no left border and no horizontal overflow. A synthetic local wishlist verified that the copy action writes its exact private URL to the clipboard and shows the existing status text. The fixture was deleted afterward. Proof: `docs/design-proof/editing-notice-*`.
- Privacy wording and editing-link behavior are unchanged. No server, database, dependency or asset changes were made. Full creator, database, HTTP-boundary, event-enabled, Safari, physical-device and screen-reader suites were not rerun for this CSS correction. Existing release requirements remain open.

## Wishlist account limits, 7 December 2026

- Applied `202612070002_wishlist_accounts.sql` to local Supabase without resetting existing data. `tests/wishlist_accounts.py`, invoked by the full database suite, passed verified-owner enforcement, two-account claim races, retry behavior, atomic 10/20 item and cash quotas, retention of 25 historical gifts, private/public projection boundaries, original expiry, account-deletion hiding/cancellation, cascaded tombstones and orphaned media handling. Existing event and cash-gift database checks also passed.
- Added `e2e/wishlist-account.spec.ts` and passed it in desktop and mobile Chrome. The final desktop run also passed on the production build. It exercised actual local OTP delivery, invalid-code rejection, canceled account creation, 10-to-20 linking, unchanged original gifts/photo bytes/QR bytes/expiry, capacity editing and removal, rejected stale anonymous edits after claiming, scoped export, direct account creation, sign-out and cross-browser recovery. Synthetic local fixture accounts/mail/media were removed afterward. Repeated development runs reached the shared local creation limiter; the rerun used an explicitly trusted loopback test server with synthetic test client IPs. Application limits were not lowered or disabled.
- All eight existing desktop/mobile launch browser checks passed, covering anonymous editing, cash methods and QR uploads, public browsing, homepage samples, guide discoverability and hero preview overlap. Separate signed-in cross-account checks rejected access to another owner's editor and omitted that list from export.
- `npm run check` passed: strict types, lint, module boundaries, custom controls, unused-code scan, zero duplicate-code findings, 33 unit tests, three backup integrity tests and production compilation. `test:launch:http` passed against production, including deferred route gates, private editor/public isolation, image/QR delivery, expiry and cleanup. Gitleaks passed with no findings.
- Production screenshots reviewed: `docs/design-proof/wishlist-accounts-dashboard-desktop.png`, `wishlist-accounts-dashboard-mobile.png`, `wishlist-accounts-editor-mobile.png` and `wishlist-accounts-login-320.png`. Checked 1440px, 390px and 320px layouts and absence of horizontal overflow. Account forms reuse the wishlist field treatment; no new native dropdowns, date pickers or library icons were added.
- Local Supabase used the supplied Confirm Signup/Magic Link templates and Mailpit. Production SMTP delivery, configuration, physical devices, hosted CI and independent review are not established by these local results.
- The retained events-enabled production build also passed `test:http` and both desktop/mobile critical browser tests for draft survival through password sign-in, reservations and guest isolation. The local preview was returned to wishlist-only mode afterward.

# Implementation status

The initial scaffold has been expanded into a functional local application. This document separates existing code from provider activation and release verification. **No public deployment or real payment processing was performed.**

Current standalone wishlist limits are **10 items without an account and 20 with a free account**, including cash gifts. Optional email-code accounts and recovery of saved lists are implemented. Earlier dated entries below describe the previous 30-item model and are superseded by the account increment at the end of this document.

## Code delivered

All Free application feature groups now have working code paths: host identity, pre-signup draft/artwork persistence, both invitation modes, versioned templates and font/color presets, cover and gift images, sharing/QR/calendar, household access and RSVP, wishlist pricing/details, private reservations/recovery, exports, lifecycle/deletion, administration and operations.

The separately gated Premium code includes event passes, Maya integration, co-hosts, custom questions, branding, gallery, reminders/cancellation, seating/print/personal views and a versioned table-layout editor with pointer and keyboard operation. The two Free template compositions and one Premium composition are neutral functional layouts; final Premium artwork, animation and polished visual collections belong to the later design phase.

The affiliate adapter preserves original URLs, validates configured merchant/affiliate domains, discloses monetization and falls back to the original link if conversion fails. It does not claim program approval, verified retail sales, commission accrual or supplier relationships.

## Remaining external and release work

- Supply production Supabase, email, Maya and approved affiliate configuration; configure domains, TLS, SMTP, trusted proxy behavior and a scheduler.
- Run email delivery/recovery tests and Maya sandbox acceptance, then merchant-enabled production smoke tests. Test actual refund/void outcomes and finalize price, terms and financial-record retention before accepting money. Unknown checkout creation outcomes remain pending for reconciliation/manual review rather than risking duplicate charges.
- Complete the hosted CI run and the authored multi-context Chromium/mobile-browser suite. The local computer-use walkthrough is recorded separately; it is not a substitute for every automated browser scenario.
- Perform physical iPhone Safari, Android Chrome and messaging-app browser checks; complete screen-reader/accessibility and staging load tests.
- Exercise backup/restore, media restoration and deletion-ledger replay on the chosen infrastructure; adopt RPO/RTO and backup retention; set alert/support owners.
- Complete a requirement-by-requirement ASVS Level 2 assessment and qualified independent security review. Current tests and self-review do not establish certification or absence of vulnerabilities.
- Complete physical-device and assistive-technology review of the integrated design. Additional Premium artwork collections remain future design work.

These are release gates, not hidden features presented as working services. Free launch does not require activating paid or affiliate features.

## Preserved later projects

Supplier catalog/checkout/dropshipping, stock/fulfillment/shipping/refunds, commission reporting from approved retailer feeds, and the agency/client/mobile/offline workflow remain explicitly future scope. There are no pretend endpoints or disabled purchase buttons for those projects. Standalone account-free wishlists are now delivered separately at `/wishlists/[slug]`; the existing `/wishlist/[slug]` remains event-linked.

## Engineering controls

Strict TypeScript; runtime schemas; shared form/domain helpers; SQL row-level and column permissions; service-only guest endpoints; cryptographic bearer tokens stored as hashes; AES-GCM recovery payloads; keyed email lookup; server-side session TTL; atomic quotas/quantity writes; idempotent payment settlement; versioned event/layout editing; image decoding/re-encoding; nonce CSP; no-store/private headers; MFA-gated administrators; redacted application errors.

Formatting, lint, import-boundary, unused-code/dependency, duplicate-code, secret, dependency, domain, database and HTTP checks are present. Duplicate scanning excludes migration history by scanning application source and uses a documented 100-token/8-line minimum to avoid treating short framework wrappers as duplicated business logic.

## Latest local continuation

The mobile browser-test contexts now inherit their project device settings, and CI includes the production HTTP boundary suite. Backup manifests verify file sizes/hashes and reject unsafe entries. The scoped database restore and separate media/deletion-replay drill passed locally. Premium table creation, keyboard movement, saved-coordinate persistence and phone-width layout were checked manually. Hosted CI, full browser-suite execution and deployment-specific recovery remain pending.

## Reference-based homepage — 1 December 2026

The public `/` route now uses a native React implementation of the latest image-reference composition: centered copy and paired actions, a central guest-view phone, staggered gift/invitation/sample RSVP cards, subtle arcs, and an occasion strip. It uses the porcelain/rose/burgundy palette with Lora headline typography and Manrope supporting text, following the latest reference-font request. The primary actions link to the existing `/new` draft flow; login, privacy and recovery links use real routes. Example dialogs are clearly labeled and perform no real reservation or RSVP writes.

Presentation CSS is scoped under a CSS-module root. The other routes retain their existing application shell. Sample content lives separately in a typed catalog, and the two preview tabs support keyboard navigation. No authentication, reservation, payment, database, entitlement or retention rules changed.

Verification: `npm run check` passed (type checking, lint, boundary checks, Knip, duplicate scan, 12 unit tests, 2 backup integrity tests, production build). Final production browser verification is recorded in `HOMEPAGE_DESIGN.md`. All previously listed external release gates remain open.

## Custom icon refinement — 2 December 2026

The homepage now uses a project-authored SVG icon set and shared typed component, replacing mixed symbol glyphs and per-icon stroke widths. No icon library was added. App checks, production build, and browser checks passed; details are in `HOMEPAGE_DESIGN.md`.

## Interactive homepage samples — 2 December 2026

Added occasion-driven entrance motion and paper colors, an unfolding invitation preview, sample gift reservation/undo, sample RSVP/undo, synchronized preview badges/counts, and brief paper confetti. All demo choices are in-memory, scoped per occasion, and reset on refresh. No backend or entitlement changes. Motion respects reduced-motion preferences. Validation and its limits are recorded in `HOMEPAGE_DESIGN.md`.

## Stationery visual revision — 2 December 2026

Replaced the homepage’s uniform pastel cards with a stronger burgundy and paper composition, custom occasion illustrations, prominent invitation artwork, a selector above the scene, and a two-panel invitation preview. Retained the Lora/Manrope families, custom icons, and all sample interactions. Production CSS stays scoped. Validation and remaining limits are documented in `HOMEPAGE_DESIGN.md`; this revision does not activate external services or change Premium scope.

## Approved design integrated into the working app, 3 December 2026

Replaced the earlier stationery homepage with the approved white photographic composition. All four celebration scenes, matching gift images, custom icons, responsive layouts and animation controls are now native React components. The primary actions open the real local-draft and account flows. Samples remain clearly labeled and in memory. System fonts, white surfaces, charcoal buttons and burgundy accents extend through the host dashboard, editor, account screens, guest invitations, RSVP, wishlists and reservation management. Premium functionality is retained. Superseded homepage components, illustrations and font assets were removed from the active source.

Added a separate invitation-only URL for each event, alongside the combined invitation/wishlist and wishlist-only URLs. This is enforced in a service-only database projection rather than CSS hiding. The invitation-only response excludes gifts and the full wishlist slug. Its RSVP wrapper reuses existing authorization, lifecycle, capacity and concurrency rules. Hosts can choose the version for personal household links, and both versions support QR/calendar downloads. Migration `202612030001_invitation_views.sql` preserves existing links and backfills a random invitation slug for retained events.

Verification and limitations for this increment are recorded in `VERIFICATION.md` and `HOMEPAGE_DESIGN.md`. External service activation, deployment, independent security review and the other release gates above remain open.

## Additional account-free wishlists, 5 December 2026

Added `/wishlists/new`, a private bearer-link editor, and a separate public browsing page with downloadable QR codes and native/copy sharing. Creators can add, edit and remove up to 30 gifts, including PHP prices, descriptions, preference notes, variants, HTTPS store links and sanitized product photos. No account is needed for creation, editing or viewing. Public visitors have no reservation, purchased-status or RSVP controls. Existing event, guest reservation and Premium flows are preserved.

Lists last 30 elapsed days from creation. Private editing does not reset the deadline. The private editing credential is stored only as a hash in the database and is absent from public projections. An HttpOnly cookie remembers the last-created list; there is no email recovery for this feature. Read-time expiry, row locks, revision checks, atomic quotas, private image storage, abuse reporting/moderation, scheduled cleanup and deletion tombstones are implemented. Backup and media restoration include both image buckets and the current wishlist deletion ledger.

The homepage and invitation draft page link to this additional flow. The existing white photographic homepage and all previous product scopes are retained. Verification for this increment is recorded in `VERIFICATION.md`; production configuration and the established release gates remain pending.

## App page design refinement, 5 December 2026

Refined non-landing pages to match the approved Wishfully brand: photographic onboarding and sign-in, grouped invitation forms and preview, event tool navigation, separate sharing cards, a collection-oriented free wishlist editor, public gift cards, account sections, utility-page hierarchy and a clearer Premium pass presentation. The landing components, business rules, APIs and database schema are unchanged. All Free and Premium scope remains.

Verification passed: `npm run check` (including 16 unit tests, three backup-integrity tests and production build), formatting, secret scan and the production HTTP regression suite. Chrome walkthroughs exercised the changed forms and desktop/mobile layouts; details are in `VERIFICATION.md` and `HOMEPAGE_DESIGN.md`. This is a local design increment; the existing provider, deployment, accessibility, physical-device and independent security release gates still apply.

## Video-reference design branch, 5 December 2026

Created `codex/celebration-reference` from the preserved `main` baseline. Replaced the photographic hero with the approved editorial composition: white canvas, lighter system typography, expanding layered panels, original sculptural envelopes/gifts/hearts, staged reveals and factual numeric sections. The four celebration photographs remain in the occasions section. Working invitation-only and invitation/wishlist samples, FAQ, responsive layouts and motion controls are included. App forms share the updated typography, colours and button shapes. Free and Premium features, backend authorization, retention rules and providers are unchanged.

Reviewed the full 29.45-second reference and documented the section-by-section mapping, asset provenance and verification in [REFERENCE_DESIGN.md](REFERENCE_DESIGN.md). Source quality checks, 16 unit tests, three backup-integrity tests, production build, formatting, secret scan and production HTTP regression checks passed. Chrome desktop and 390px/320px checks covered the modified layout and controls. No new dependencies or schema migrations. External release gates above remain open.

## Control and icon consistency, 5 December 2026

Refined the reference branch with shared flat tabs, an underlined active-navigation state, consistent 12px control corners, neutral media/close controls and a redrawn custom icon set. Removed the decorative flower, mismatched stroke overrides and raised hover-button effects. Invitation modes and occasion choices now share one keyboard-accessible component; all four occasion labels fit at 320px. Occasion animation pauses during keyboard interaction within its section. Existing backend and Free/Premium behavior is unchanged.

Verified left/right arrow selection and wrapping, Home/End, Tab into the named panel, both sample invitation modes, Escape dismissal, matching app navigation and 320px/390px/desktop layouts. Repository quality checks and production build passed; verification remains local and does not replace the release gates above. Details and visual rules are in REFERENCE_DESIGN.md.

## Original Wishfully icon family, 6 December 2026

Replaced the generic-looking monoline catalogue with an original paper-and-ribbon family. Five newly generated transparent symbols cover invitations, wishlists, sharing, dates and privacy. Page introductions, empty collections, gift placeholders and landing feature panels use these illustrations. Compact controls use matching hand-authored filled SVGs, including folded-triangle playback, ribbon-tail pause and a folded check. Selects share an original chevron asset. Removed the previous path catalogue, unused clipboard/shield glyphs and obsolete size selectors. No icon library or dependency was added.

The five WebP symbols total 84,946 bytes. Shared components keep illustrated and compact treatments separate, preserve decorative accessibility semantics and retain existing button labels and keyboard behavior. Native browser date/time controls retain their platform UI. All backend, Free and Premium scope is unchanged. Asset paths, generation mode, final prompts and design rules are recorded in [ICON_SYSTEM.md](ICON_SYSTEM.md).

Verification: `npm run check` passed, including TypeScript, lint, boundaries, unused-code and duplication checks, 16 unit tests, three backup-integrity tests and a production build. Chrome checks covered desktop, 390px and 320px layouts, image loading on coloured surfaces, 44px dialog-close targets, keyboard close, invitation-mode tabs, playback pause/resume, next-scene selection, FAQ expansion and the native selector using the custom chevron. No horizontal overflow was observed. These are local visual and interaction checks; physical-device, screen-reader and the existing deployment/provider/security release gates remain open.

Formatting and the secret scan also passed. Visual evidence: [icon family](design-proof/icon-family.png), [landing feature symbols](design-proof/icon-system-features.jpg), [desktop onboarding](design-proof/icon-system-app.jpg), [mobile invitation](design-proof/icon-system-mobile.jpg).

## Clear product copy, 6 December 2026

Rewrote homepage headings, feature descriptions, calls to action and FAQs around the main purpose: add gift ideas and store links, then share a wishlist by link or QR code. Event invitations and RSVP are explained as an additional flow. Creation, sign-in, editor prompts and metadata use the same direct language. Copy distinguishes account-free browsing-only wishlists from event wishlists with reservations, identifies when hosts must sign in, explains the two invitation links, and accurately describes gift privacy, store purchases and the 30-day expiry. No em dashes were introduced.

Corrected the free-wishlist preview, which previously opened the event sample. It now shows only gift ideas, with no reservation, RSVP or budget-filter controls. The invitation-only and invitation-with-wishlist samples retain their existing behavior. These are local samples; no database or protected business rules changed. Premium scope is retained. Added space above the hero artwork and placed closing artwork below the copy on smaller screens to keep the longer explanations and buttons readable.

Verification: final `npm run check` passed, including 16 unit tests, three backup-integrity tests, type/lint/boundary/unused/duplicate checks and production build. Formatting and secret scan passed. Chrome checks covered desktop and 390px/320px widths, correct CTA routes, creation and sign-in language, FAQ expansion, all three sample types, event reservation/cancellation, RSVP, invitation-mode keyboard selection and Escape dismissal. The free sample had zero RSVP or reservation controls. No horizontal overflow was observed; the mobile closing controls remain clear of the artwork. Physical devices and screen readers were not tested in this increment, and the established external release gates remain open.

Visual evidence: [desktop copy](design-proof/clear-copy-desktop.jpg), [mobile copy](design-proof/clear-copy-mobile.jpg). Copy rules are recorded in REFERENCE_DESIGN.md.

## Custom form controls, 6 December 2026

Replaced native selects and date/time and colour pickers throughout the draft editor, host event and Premium screens, guest RSVP and reservation forms, and homepage sample. Uploads use custom buttons and filename feedback. Checkboxes, radios, number fields and disclosure indicators use Wishfully styling. Shared client components retain the original form names and values, Philippine wall-clock dates, server actions, browser drafts and reset/error restoration. Inline constraint feedback replaces browser validation bubbles. All existing features and Premium scope remain in place, with no schema, service or dependency changes.

The custom-control rule is recorded in `AGENTS.md` and enforced by `npm run controls`, now part of `npm run check`. Semantic HTML remains for keyboard and accessibility behavior. Browsers still require the OS file chooser after the custom upload button is pressed.

Verification: `npm run check` passed with type checking, lint, architecture/control guards, unused/duplicate checks, 20 unit tests, three backup tests and the production build. Formatting and the secret scan also passed. New calendar tests cover leap days, invalid values, month/year boundaries, a complete calendar grid and the Philippine midnight boundary. Existing browser regression specifications were updated for the new controls but the full authenticated E2E suite was not rerun in this increment.

Manual Chrome checks covered custom dropdown keyboard navigation, typeahead, Escape cancellation, Tab commitment, selection inside a modal, live sample budget filtering, date selection and month keyboard movement, invalid time/hex values, colour application, form validation, draft refresh, server-error restoration and form reset. Desktop, 390px and 320px layouts were checked. The calendar and colour dialogs fit the narrow viewport without horizontal overflow. The upload button successfully triggered a file-chooser event, but automated file selection was blocked because the browser extension lacks file-URL access, so completed uploads were not verified in this increment. Physical iOS/Android devices and assistive-technology testing remain release checks, alongside the existing external-service and deployment gates.

Proof: [custom dropdown](design-proof/custom-dropdown-desktop.jpg), [calendar at 320px](design-proof/custom-calendar-mobile.jpg).

## Reference motion refinement, 6 December 2026

Re-reviewed the complete local reference and its transition frames, then refined the existing branch. Hero panels straighten before the expansion finishes, the artwork has a longer independent movement phase, and the white content section rises across the full viewport. Scroll motion uses time-based damping and transform inputs instead of changing card width/top. Geometry reads occur on resize/content changes, and the initial card position stays stable through hydration. Decorative motion pauses offscreen and in hidden tabs. Header and artwork positions preserve caption legibility on narrow screens.

Occasion photographs now crossfade with a small position/scale change, without an empty interval or blur. Removed the previous phase state and timer chain. Manual selection, all four scenes, pause/next controls and focus/visibility guards remain. Existing app functionality, custom controls, generated icons and Free/Premium scope are preserved. No dependencies, APIs or database rules changed.

Verification: `npm run check` passed, including TypeScript, lint, architecture/control guards, unused/duplicate checks, 22 unit tests, three backup-integrity tests and production build. New motion tests cover stage ordering, bounds, reversal and refresh-independent damping math. Chrome review covered desktop, 390px and 320px layouts, expansion, the white section handoff, caption/header legibility, image loading, all four occasion choices, overlapping transition opacity and pause/next behavior. No horizontal overflow was observed. The 390px card top was identical before and after hydration. Offscreen hero animation was observed paused.

Native keyboard verification confirmed that the sample dialog opens and closes at the same scroll position, returns focus to its visible trigger and preserves artwork playback controls. Formatting and the redacted secret scan passed. The local production preview remains open in Chrome.

This is a local presentation refinement. No frame-rate benchmark, Safari/physical-device run or screen-reader verification was performed. Reduced-motion behavior was reviewed in source; OS-level testing remains pending. The full authenticated E2E suite was not rerun because protected business flows were unchanged. The established external-service, deployment and security release gates still apply. Detailed design comparison and visual evidence are in [REFERENCE_DESIGN.md](REFERENCE_DESIGN.md).

## Lower-page motion, 6 December 2026

Compared the reference's demo, editorial, feature-card, factual-row, FAQ and closing sequences with the app. Replaced uniform block entrances with staged product tiles and paper, line reveals with growing decorations, settling feature cards, independently animated factual-row elements and dividers, a photographic frame/caption entrance and a layered closing panel. FAQ answers animate open and closed in supporting browsers, with a semantic disclosure fallback. Decorations have clearer space around the heading, and phone motion uses smaller travel. Existing occasion playback, custom controls, app behavior and all Free/Premium features remain.

Shared line markup and a dedicated section observer keep the implementation separate from hero scroll geometry. The observer runs entrances once, preserves visible content during hydration/restoration, skips delayed motion on keyboard focus and cancels counter frames on cleanup. No new scroll handler, dependency, image asset, API or database change was added.

Verification: `npm run check` passed, including type/lint/boundary/control/unused/duplicate checks, 22 unit tests, three backup-integrity tests and production build. Chrome checks covered the staggered demo timing, settled feature cards, complete heading text, factual counter completion, FAQ expansion/collapse, closing layers, keyboard-triggered immediate visibility, and desktop/320px/390px layouts. No horizontal overflow was observed. The seven desktop FAQ rows return to the same 76px closed height, and intermediate expanded/collapsed heights were observed during transition.

Reduced-motion and non-enhanced behavior were reviewed in source. Physical-device frame-rate measurements, Safari and screen-reader runs remain outstanding. Protected business flows and the authenticated E2E suite were not rerun for this presentation increment. The existing external release gates remain in effect. The section mapping and implementation details are in [REFERENCE_DESIGN.md](REFERENCE_DESIGN.md).

## Reference art-style alignment, 6 December 2026

Revisited the full-resolution geometric scene in the supplied video. Replaced the realistic paper, satin and wax decorations with six original illustrations using broad matte faces, controlled bevels, contrasting side colours and stippled shading. The hero, editorial decorations, feature cards, closing panel and app symbols share this family. Envelope and gift now use one asset each across placements. The hero has a flat wine backdrop and a textured extruded CSS disc; live envelope lettering uses the system font. Product photos, celebration photos, custom SVG controls, existing motion and all Free/Premium behavior remain intact.

The six transparent WebP sources total 620,704 bytes. Superseded raster assets were removed; no runtime dependency, service, schema or permission change was added. The built-in image-generation prompt set and final asset paths are in [ARTWORK_DIRECTION.md](ARTWORK_DIRECTION.md).

Verification: `npm run check` passed, including type/lint/boundary/control/unused/duplicate checks, 22 unit tests, three backup-integrity tests and production build. Chrome visual checks covered the hero, lower feature illustrations, closing panel, wishlist creation and privacy page, with desktop, 390px and 320px layouts. No document-width overflow was observed at those widths. All inspected artwork loaded, including the six shared assets. The floating-art pause control also pauses the new disc and resumes correctly. Saved production screenshots are linked in [REFERENCE_DESIGN.md](REFERENCE_DESIGN.md).

This pass changes presentation only. Authenticated E2E and database suites were not rerun. Reduced-motion CSS and pause selectors were reviewed in source; physical-device performance, Safari and screen-reader checks remain outstanding. Existing release gates remain in effect.

## Two-way section redesign, 6 December 2026

Replaced the nested grey wishlist/invitation cards with two editorial compositions: an ivory wishlist sheet on yellow with a photographic gift, and a wine invitation on blush with a contrasting paper layer. Both use the existing geometric artwork, live system-font text, subtle rotation and the shared entrance observer. Descriptions and creation links now sit outside the scenes. Removed the old avatar, miniature product grid, bordered serif invitation, redundant sharing strip and all their unused styles/keyframes.

The dedicated `WaysToUse` component owns only the invitation-mode selection and presentation. Existing sample data, dialogs and custom keyboard-accessible tabs are reused. The free-wishlist preview has no reservation controls; invitation-only and invitation-with-wishlist previews retain their separate behavior. A hand-authored directional SVG extends the existing glyph family. No new raster assets, dependencies, APIs, data rules or Free/Premium scope changes were introduced.

Verification: `npm run check` passed, including type/lint/boundary/control/unused/duplicate checks, 22 unit tests, three backup-integrity tests and production build. Chrome checks covered all three preview types, Escape dismissal, arrow/Home tab navigation, visible tab-panel focus and desktop/390px/320px layouts. Small labels remain at least 12px. The 768px review found a paper corner touching the scene edge; increased the tablet scene height by 20px and rebuilt production. No horizontal page overflow was observed. See [REFERENCE_DESIGN.md](REFERENCE_DESIGN.md) for production screenshots.

Reduced-motion behavior was reviewed in source. Physical devices, Safari, screen readers and the authenticated/database suites were not rerun for this presentation change. Existing release gates remain in effect.

## Wishlist-only launch and cash gifts, 7 December 2026

The default application is now wishlist-only. Homepage copy, examples, navigation, metadata and privacy describe items and cash gifts. Invitation, RSVP, reservation and Premium code/data remain preserved behind the build-time `NEXT_PUBLIC_ENABLE_EVENTS` opt-in. Their page/API routes return 404 during launch, and deferred server actions reject calls even if sent to another page. Event notification delivery and Premium provider activation are also gated. Existing account security/export/deletion and administrator moderation remain available; new event-host signup is hidden and gated.

Standalone lists can mix item gifts and cash gifts. Cash gifts have an optional PHP savings goal and up to three provider-neutral receiving methods, each with a wallet/bank label, recipient name, optional account details and a QR image. Acknowledgement of public visibility is required when saving details or uploading a QR. Guests need no account to view details, copy account text or download a PNG. No transfer is initiated, funds held, recipient verified, contribution recorded or payment confirmed by Wishfully.

Migration `202612070001_cash_gifts.sql` was applied to the disposable local backend. RLS/service-only RPCs, hashed private credentials, parent-row locking, revision validation, atomic quotas, current-media ownership and request-time expiry protect the new records. Payment QR pixels are preserved by lossless re-encoding without crop/resize; metadata is stripped. Removal/expiry uses the existing retryable object-cleanup and backup manifests. Old items migrate as regular item gifts.

Verification passed: Node 24.23.0 production builds in both release modes; final `npm run check` with 28 unit tests, three backup tests, type/lint/boundary/custom-control/unused/duplicate checks; complete PostgreSQL authorization/concurrency suite including cash-method isolation and quotas; production HTTP suites for launch and event modes; desktop and mobile Chrome creator/guest QR flow and preserved invitation/reservation regression. Eight applicable browser scenarios passed across the two modes, with deliberately inapplicable scenarios skipped by mode. QR download pixels match the original generated test code. A minor development-only minimatch advisory was fixed by updating its locked transitive version from 11.0.9 to 11.0.10; the dependency scan reports zero known vulnerabilities.

Visual review covered desktop, 390px and 320px widths. Removed an empty status strip and prevented open payment methods from stretching neighboring cards. Saved examples are under `docs/design-proof/cash-gifts-*` and `wishlist-launch-*`. No new icon library was added; copy/download glyphs extend the existing custom family.

Limits: this remains local implementation, not a public deployment or release approval. The proposed smaller anonymous quota and account-linked expansion are not delivered in this increment; the existing 30-gift private-link model remains. Supabase Storage remains in use, with R2 migration deferred. Production configuration/scheduler, real wallet-app scanning/import and physical-device testing, load testing, operator details/terms, hosted CI and independent security review remain open. QR images are creator supplied and not validated against a payment provider. All previously planned invitation/Premium and agency scope remains in the specification.

## Copy, UX writing and search readiness, 7 December 2026

Reworked the launch copy around creating and sharing a wishlist with optional cash gifts. The landing page now has a real three-step workflow, clearer Christmas context, explicit 30-day expiry and fewer repeated limitations. Creator/recipient wording replaces leftover event language where appropriate. Gift fields identify optional information, item and cash names differ, and public sharing controls distinguish wishlist links/QRs from payment QRs. Editing-link recovery copy now agrees with the actual account-free model. Expiry displays the time as well as the date in Philippine time.

Added three first-party editorial guides covering Christmas wishlists, cash gifts/payment QRs, and sharing a wishlist. Each has useful product instructions, internal links and a creation CTA. Page titles, descriptions, canonical URLs, Open Graph/Twitter metadata and a generic original social-preview image are implemented. `SEARCH_INDEXING=true` plus a valid HTTPS public origin enables only the homepage and guides. Personal lists, editing pages, creation and accounts remain noindex; private credentials never enter canonical/social metadata or the sitemap. Local/staging indexing remains disabled. Operator/contact copy accepts real `SITE_OPERATOR_NAME` and `PRIVACY_CONTACT_EMAIL` values; neither has been supplied, so the development notice remains truthful.

Server validation now returns specific field/limit guidance. Expected user-facing failures use an explicit application error type; unknown infrastructure errors retain a generic message and reference without revealing their details. Rate limiting is unchanged, with clearer feedback when reached. Cancelling native device sharing no longer produces an error message. Original custom controls, approved artwork, invitation/Premium implementations, data rules and quotas are preserved.

Verification: Node 24 production builds in both release modes; `npm run check` with 32 unit tests, three backup tests, strict types, lint, boundaries, custom controls, unused-code and duplicate checks; both production HTTP suites; six applicable desktop/mobile browser scenarios in launch mode and four in event mode. Search-on and search-off responses, editorial-only sitemap contents, personal noindex, private metadata exclusion, generic PNG social image and 1440/390/320 layouts were inspected. Formatting, Gitleaks and diff checks passed. Evidence is saved under `docs/design-proof/copy-*`.

This is a local delivery. Production domain, operator/contact details, final terms, search-platform verification, real social-preview import, physical devices/Safari, independent security review and existing deployment gates remain open. No claim is made about rankings, search volume or conversion improvement without production data. No schema, dependency or infrastructure-provider change was made.

## English marketing refinement, 7 December 2026

Applied the approved marketing audit to the homepage, creation page, sample dialogs, shared-list metadata and three guides. Copy now stays in English without em dashes, explains benefits before setup, uses consistent primary creation actions, separates the 30-gift allowance from the 30-day expiry, and removes an unsupported claim that the recipient knows the sender. Christmas is the main launch sample; the four existing celebration photos and their occasion samples remain available. The closing invitation to create a list is more specific to people asking for gift ideas.

The cash-gift example now uses the same receiving-detail component as a real wishlist. Its copy and download controls work with explicitly fictional details and a QR containing only a non-payment sample message. The PNG itself says it is not for payments. CSS additions apply only to those sample controls. Existing layouts, fonts, palette, artwork, photographs, scroll/entrance animations and protected data rules are retained. Invitation and Premium features remain hidden for launch and preserved for later.

Verification: `npm run check` passed with 32 unit tests, three backup tests and the static checks/build. Both launch and event-enabled production builds succeeded. Six applicable desktop/mobile launch browser scenarios passed across the workflow run and the corrected marketing-test rerun. Visual checks covered 1440px, 390px and 320px, including the sample QR controls, creation, guides and all four celebration tabs. No horizontal overflow or browser errors were observed. See the matching verification entry for scope and limitations. This remains local implementation; prior deployment and external release requirements still apply.

## Conversational copy and product clarity, 7 December 2026

The launch headline now says what the app does and why it helps: “Make a wishlist. Help them choose a gift.” Supporting copy explains gift ideas, store links, optional cash gifts and sharing by link or QR. The guessing idea supports this explanation instead of standing alone as the product message. The social image and its alternative text use the same headline.

Audited and revised benefits, setup steps, FAQs, creation and empty states, cash-gift help, shared-page messaging and all three guides. The voice uses familiar words, contractions and concrete next steps. The guides quote actual control labels and retain clear explanations of the 30-gift allowance, 30-day expiry, public sharing, private editing links and external payments. Copy remains English with no em dashes. Layouts, styling, artwork, motion, business rules and hidden invitation/Premium scope are unchanged.

Verification: `npm run check` passed with 32 unit tests, three backup tests and all static checks. The final launch production build and four desktop/mobile marketing browser cases passed. Visual checks covered 1440px, 390px and 320px, including the expanded editing-link FAQ, creation page, cash-gift guide and generic social preview. Formatting, secret scanning and diff checks passed. This is a local copy revision, not a public deployment or evidence of improved conversion. Previous external release gates remain open.

## Guide and wishlist form design refinement, 7 December 2026

Replaced the guide index’s three pastel cards with numbered article rows, topic labels, full-row links and visible keyboard focus. One existing gift illustration introduces the page. Article creation prompts now use simple dividers rather than another promotional card. Guide content, URLs and metadata remain intact.

The wishlist creation page now uses an open two-column layout, the existing envelope illustration and a compact outline of the setup process. Fields share a smaller corner radius, clearer boundaries and understated optional labels. On phones, redundant form-heading copy and decorative artwork are omitted. The editor uses dividers for gifts, payment details and sharing instead of nested bordered cards. Custom disclosure indicators reuse the existing icon assets. Removed superseded guide and creation styles; no icon library or new generated imagery was added.

Verification: `npm run check` passed with 32 unit tests, three backup tests and all static checks. Final production build passed. Six launch-mode desktop/mobile browser scenarios passed, covering the guide links and complete account-free item/cash/QR/deletion flow; the two deferred event cases were intentionally skipped. Additional visual and keyboard checks covered 1440px, 390px and 320px, custom validation, editable names and synthetic item/cash records. No horizontal overflow or page errors were observed. Form actions, field names, validation, authorization, expiry and hidden invitation/Premium functionality are unchanged. This is a local design increment; existing external release gates still apply.

## Hero preview and editing notice, 7 December 2026

Fixed the next homepage section covering the bottom of the preview button during scrolling. The artwork panel now fits its sticky container, and caption spacing accounts for the section overlap and short screens. The existing rounded section transition and scroll animation remain. Replaced the private editing-link notice’s coloured background and left stripe with plain text, a darker heading and a subtle bottom divider. Its warning and copy action are unchanged.

Verification: Node 24 `npm run check` passed with 32 unit tests, three backup tests, static checks and the launch production build. Six desktop/mobile marketing browser cases passed, including a new regression that checks button hit targets through forward/reverse scrolling, mouse and keyboard activation, dialog return and reduced motion. Additional checks covered 1440×900, 1280×720, 390×844 and 320×568 hero layouts and the editing notice at 1440/390/320px. A synthetic wishlist verified private-link copying and was deleted. No schema, authorization or data rules changed. This is a local correction; existing release gates remain open.

## Optional wishlist accounts and 10/20 limits, 7 December 2026

Implemented ten items without an account and twenty with a verified free account. Cash gifts consume one item. The shared editor displays the applicable limit, keeps editing/removal/sharing available at capacity and offers optional signup without discarding saved content. Existing lists above the lower caps retain every gift. Insertion limits are enforced in PostgreSQL under the existing parent-row lock, including concurrent requests.

Creators can use an emailed six-digit code to sign up or sign in, save an existing anonymous list, create a list directly in their account, and find lists in My wishlists from another browser. Linking preserves gift/image IDs, public URL, QR and original 30-day expiry. Pending ownership uses an HTTP-only cookie, with an encrypted ten-minute email challenge and server-side send/verification rate limits. Verified account ownership is checked on every application mutation; an old private editing URL cannot bypass sign-in after linking. Public links never prove ownership. Guests continue browsing without accounts or reservation controls.

Account export includes saved lists and their gifts/receiving details without management credentials. Account-deletion requests immediately hide linked lists and media; cancellation restores only unexpired lists. Account purging records wishlist tombstones before cascading deletion, with orphaned storage cleaned by existing jobs. Anonymous lists remain separate. Migration `202612070002_wishlist_accounts.sql` was applied locally without resetting data. New account forms use the existing open form treatment and custom controls. Marketing, guide, privacy and expiry copy now explain the limits and optional account recovery. Invitation and Premium scope remains hidden for launch.

Verification: the full PostgreSQL suite passed, including competing claims, verified-account requirements, atomic 10/20 quotas, historical oversized lists, public/private separation, expiry, deletion and media cleanup. Desktop and mobile Chrome account flows passed; the final desktop flow also passed against the production build. Tests covered real local email codes, invalid-code rejection, canceled signup, preserved photo/QR bytes, cash gift counting, editing/removal at capacity, stale anonymous form rejection after linking, export, sign-out, recovery on another browser and signed-in list creation. All eight existing launch browser checks passed. A separate browser check denied another account access to the editor and export. Production HTTP launch/expiry/media checks passed. `npm run check` passed with 33 unit tests, three backup integrity tests and the production build; Gitleaks found no secrets. Production layouts were checked at 1440px, 390px and 320px.

Production Auth SMTP, six-digit email templates and deployed confirmation/redirect settings still need configuration and delivery testing. Local tests used only synthetic `example.test` recipients in Mailpit. No real mail, provider activation or public deployment occurred. Existing physical-device, staging, hosted CI and independent security-review gates remain.

The preserved events-enabled production build, HTTP suite and two desktop/mobile critical event browser checks also passed. The local server was returned to wishlist-only mode; invitation and paid features remain hidden.

## Centered homepage navigation, 7 December 2026

The homepage header now uses equal left and right grid columns so its navigation aligns with the center of the page regardless of the logo and creation-button widths. Compact tablet spacing keeps all five links and the creation button visible; the existing phone layout remains in place. A shared CSS padding variable also replaces the ineffective tablet padding override.

Verified the production layout at 13 widths from 320px to 1920px: visible navigation stayed centered within one pixel, with no header overlap or clipping. The My wishlists link opened sign-in correctly. All six existing desktop/mobile launch browser checks passed, including the hero scroll handoff. The production build, custom-control policy check and formatting passed. Screenshots are under `docs/design-proof/header-centered-*`. This change affects homepage layout only; account and database behavior was not changed or retested.

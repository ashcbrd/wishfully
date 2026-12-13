# Implementation status

## Public card hover inset, 13 December 2026

Public grid cards now have at least 12px of inner padding for every design, including The wish edit, whose zero-padding token let its hover outline touch the image and text on desktop. Padding is present before hover to prevent layout shifts; phone cards retain their existing 12px inset. Expanded modal layout is unchanged. Production build (including TypeScript) and custom-control checks passed.

## Guest publish priority, 13 December 2026

Moved the optional Save to a free account prompt immediately below the publish/share section in the editor rail. The same order applies at the guest item limit, with no duplicate prompt above the gifts. Guests can still publish without signing in.

Validation: production build, typecheck, custom controls and targeted ESLint passed. 259 unit tests passed on the initial run; three image-rendering tests timed out under concurrent build load, then both affected suites passed in isolation (8 tests). No test limits or assertions were changed.

## Mobile illustration refinement and Christmas autoplay, 13 December 2026

Refined all four illustrated public surfaces and their shared chooser previews. Velvet uses a layered cream invitation, gilt edging and dimensional ribbon/seal; Daydream keeps its desktop sidebar but uses a full-width illustrated mobile header; Conservatory now has a framed botanical window and full-width mobile typography instead of a small floating image; Christmas has a larger illustrated tree/parol scene with green, red and gold framing. Story layouts and QR placements are unchanged. Two-column mobile gifts, normal filtered card widths and existing themed detail dialogs remain intact.

Christmas public views attempt audible playback at 25% volume on mount. Browser-blocked autoplay retains the Play button; actual media events drive the Play/Pause label. Audio stops on unmount, hidden tabs and seasonal expiration. Other designs and appearance previews do not mount the audio component. Browser policy may still require one tap.

Validation: 262 unit tests, production build, typecheck, lint and custom controls passed. All four designs passed 1440/1280/820/390/320px checks for overflow, two-column phones, consistent filtered widths and gift dialogs. Separate 580/390/320px containers within a desktop viewport passed long-title/art separation checks. Real Chrome playback checks passed both permitted autoplay at 25% volume and blocked-autoplay manual play/pause, plus no audio in Velvet.

Refreshed the Desktop Threads set with the current four-gift grid and themed product modal, retained the working English Story/QR, and added the updated clearly-labelled mock QR as an optional image. Posting images exclude the account avatar. Previous files are archived separately.

## Personal invites and referral progress, 13 December 2026

Added **Invite friends** to the authenticated profile menu at `/account/invite`. The page provides a stable personal invite link even before the owner creates a wishlist, copy/native sharing, 0/3 progress, previews of Velvet Invitation, Daydream Club and The Conservatory, and an unlocked state. All three Story/public/modal design sets unlock together. Christmas remains a separate signed-in seasonal reward.

Personal invite acceptance uses a server-authenticated encrypted 30-day cookie, bound into the Google PKCE intent. Attribution is registered before a guest wishlist is claimed. Only a new verified account publishing its first nonempty wishlist earns credit. Personal and existing public-wishlist referrals share one deduplicated credit table and durable reward. Self/existing-account/invalid/expired invites are rejected. Concurrent qualifying credits are serialized. Account deletion cascades referral records. Apply `202612130002_personal_invites.sql` before deploying.

Validation: 254 unit tests plus five progress/unlocked render cases passed; both desktop and phone browser flows passed against disposable local Supabase. Both database suites passed with rolled-back fixtures, covering qualification, rejection, deduplication and three-design unlocks. Typecheck, lint, custom controls, boundaries, unused/duplicate checks and production build passed. Google handoff is covered by mocked provider tests; this increment does not claim a new live Google signup or physical-device test. Existing launch gates remain.

## Premium and seasonal HTML design previews, 13 December 2026

Latest refinement: matched all four artwork sets to the landing-page second-section matte, softly faceted illustration family. Preserved public/modal layouts and distinct QR coordinates. Velvet now has a tall invitation and side bow, and Daydream headline/scene are straight while its ticket stays tilted. Five-width prototype checks, audio/offline checks and all four rendered QR decodes passed. Typecheck, controls and production build passed.

Source fixes: row-menu hover/open state uses a subtle pale tint; empty appearance previews use four labelled sample gifts and photos without changing actual wishlist data or the appearance save payload. These source changes and the prototype refinement have not been deployed.

QR composition revision: replaced the shared bottom Story panel with four individual treatments: invitation card, floating ticket, hanging garden tag, and ribbon-tied Christmas gift tag. The HTML previews passed the five-width layout matrix. Production integration remains on hold following the requested design revision; Christmas creator access will require server-verified sign-in when integrated.

Illustration pass: generated four transparent dimensional artwork assets with the built-in image tool, using the existing Wishfully envelope as a style reference. Velvet uses a ribbon/envelope/seal scene, Daydream clouds/hearts/stars, Conservatory a flowering garden arch, and Christmas a green tree/red bows/parols/gifts. Shared art appears in each public hero, illustration-only Story and compact gift-modal banner. Christmas retains green/red styling and five-colour lights. Artwork and complete prompts are stored in the preview folder. These supersede the earlier flat decorative Story treatments.

Created standalone HTML prototypes in `outputs/premium-designs/`: Velvet Invitation, Daydream Club, The Conservatory, and Pasko, With Love. Each has a responsive public wishlist, 9:16 Story composition, and matching product/cash gift dialog. Sample filters preserve normal card widths and first-column placement; phones use two columns.

Christmas alone has opt-in credited CC BY 4.0 instrumental audio, pausable snowfall/twinkling lights, reduced-motion support, and a demonstrable expiry at `2027-01-07T00:00:00+08:00`. The preview switches to free Classic without changing sample gifts and stops audio. The audio is Kevin MacLeod's “Wish Background,” a Christmas instrumental, not a licensed Filipino recording. Track attribution and excerpt modifications are documented in the preview README and public credit.

Chrome checks passed across 1440/1280/820/390/320px for all four sets: overflow, row heights, filtered card size/position, modal fit/Escape/focus return, Story ratio/fit, illustration-only Story imagery, matching modal artwork, five light colours, reduced motion, and simulated/clock expiry. Separate media/offline checks verified playback, stopping audio at expiration, pausing effects, and file-URL HTML operation. Screenshots and reproducible prototype checks are included in the output directory.

These are design previews, not a production deployment. Referral qualification/entitlements, integration into the production template registry and Story renderer, server-time seasonal enforcement, and production fallback remain integration work. Existing production launch gates remain unchanged.

The application is deployed at `https://wishfully.me` on Railway trial hosting with hosted Supabase and verified Google sign-in. This document separates existing code from provider activation and release verification. **Deployment is not public-launch approval. No real payment processing is enabled.** Earlier dated entries describe the state at that time; the latest deployment entries supersede them.

Current standalone wishlist limits are **10 items without an account and 20 with a free account**, including cash gifts. Optional Google sign-in and recovery of saved lists are implemented. Local and hosted Google activation are verified, including the custom domain; remaining hosted acceptance cases are recorded in [setup](GOOGLE_SIGN_IN.md). Email-code sign-in is removed. Earlier dated entries below describe the previous 30-item model and are superseded by the account increment.

## Full-page sample wishlists and detail cleanup, 12 December 2026

Homepage wishlist previews now navigate to `/wishlists/sample/[occasion]`, using the shared public presentation, site navigation/footer and create action. All six sample occasions are supported; unknown occasions return 404. The existing invitation demo remains a dialog behind the events flag. Phone gift details remain dialogs; their inherited bottom divider and extra bottom padding are removed. Sample routes live beneath the reserved wishlist prefix to avoid custom-link collisions.

Production build, ESLint, formatting, controls and 235 unit tests passed. The 22 selected production browser cases passed (two duplicate mobile viewport matrices intentionally skipped), covering desktop/laptop/tablet/phone, browser Back, sample QR download/copy, modal focus and hidden-price behavior.

## Mobile card padding correction, 12 December 2026

Compact phone cards now have consistent 12px inner padding, including the image, text and detail-action alignment. This replaces template-dependent padding that resolved to zero in the plain design. Production build, custom-control checks and all six responsive gallery cases passed across phone, tablet, laptop and desktop widths.

## Mobile gift details, 12 December 2026

All six public templates and the sample wishlist use two compact columns on phones (up to 600 px), including saved list layouts. Tapping a card opens its full details in the shared accessible dialog; prices remain governed by visibility settings, and cash gifts retain receiving details and QR actions. Desktop/tablet layouts retain their existing layout controls. Dialog dismissal restores card focus and nested dismissal preserves the sample preview.

## Consistent primary actions, 12 December 2026

Primary app, homepage, dialog-save, appearance-save, picker, design-gate and public creation actions share fixed burgundy button tokens (#702d44 and #562236 on hover). Disabled appearance saves use the same accent with reduced opacity. Secondary, destructive and Google-branded controls retain their distinct semantics. Removed the redundant dashboard-only accent override. Production build and custom-control checks passed; responsive browser evidence is recorded in VERIFICATION.md.

## Balanced desktop empty state, 12 December 2026

The empty wishlist card centers its illustration and text columns as a group on wide screens, with a wider 560px text column. This distributes unused space evenly instead of leaving it on the right. Tablet and stacked phone layouts retain their responsive padding. The create action uses the burgundy accent on every screen and fills the content width on phones. CSS formatting, custom-control checks and production build passed; live responsive verification is recorded in VERIFICATION.md.

## Account simplification and empty-state spacing, 12 December 2026

The empty My wishlists card has responsive inset padding on every side, and its gift illustration no longer has a contrasting circular background. Signed-in headers keep Create wishlist in the profile dropdown without a duplicate adjacent action; signed-out navigation retains creation and optional sign-in.

Removed the account authenticator interface, enrollment/verification/removal server actions, factor query and component, and the obsolete HTTP enrollment fixture. Local TOTP enrollment/verification is disabled. Administrators now use the existing server-verified session and explicit `ADMIN_USER_IDS` allowlist without an app authenticator requirement. This intentionally removes that second-factor requirement; ordinary users remain excluded. Supabase-managed auth tables and existing provider data are not dropped.

Validation: full `npm run check` passed, including 235 unit tests, administrator allowlist rejection/acceptance tests, lint, boundaries, custom controls, unused/duplicate checks, backup/maintenance tests and production build. Responsive browser and live deployment evidence is recorded in VERIFICATION.md.

## Button audit, 12 December 2026

The live guest, creator and Google-account button audit found a remaining homepage-footer My wishlists link for signed-out visitors. The footer now offers Sign in to guests, while account navigation remains in the profile menu. The clean local production-browser suite passed 68 cases with six intentional skips, and 231 unit tests, lint, custom controls and production build passed. Live upload/crop, editing, publishing, copying, downloads, account claiming and sign-out worked. Google displayed the Wishfully name and logo. See VERIFICATION.md for exact coverage and the destructive, external-service and physical-device exclusions.

## Code-quality remediation and forwarded-IP verification, 11 December 2026

Refactored all 19 functions flagged above complexity 20 and both nesting findings into named Worker handlers, validation/preparation operations and UI sections. Authentication checks, write ordering, partial-save feedback and existing limits remain unchanged. Removed the redundant Worker entry in Knip. Application and Worker lint now enforces complexity 20 and nesting depth four.

The source checks, 227 unit tests, seven backup/monitor tests, four maintenance tests, all 18 disposable database groups, local R2 integration and production build passed. CI run 48748652493 passed both launch modes: 44 desktop/mobile browser tests in wishlist-only mode and 35 in invitation-enabled mode, with mode-specific skips. The local full run passed 42 cases; two mobile cases timed out during a prolonged host interruption. Both passed a focused rerun with idle-sleep prevention enabled: custom-link editing in 3.9 seconds and Story exports/failure recovery in 1.7 minutes. No test expectations or timeouts were weakened.

Live Railway ingress verification passed: six baseline/forged-header variants advanced one shared rate bucket. A bounded invalid-payload test reached HTTP 429, and six further requests with rotated forged IP headers remained blocked. These tests created no wishlists, accounts or media. No header bypass was reproduced, so the current limiter identity implementation was retained. The six-variant bucket test also passed after the web rollout. Retest when changing the ingress; this is not a comprehensive security sign-off.

Commit `418fc75` is deployed as Railway web deployment `91d13f33-74c0-4202-823a-eba6796c5807`. Media Worker version `c93371a6-d700-4987-814c-0b30db2c4af6` and backup Worker version `07bd4cc0-5912-47f0-bd4c-2765f53f94e6` are deployed. The homepage, login and authenticated health endpoint returned 200; production health workflow 48755175937 passed after deployment, including backup freshness.

## Automatic backups and failure alerts, 11 December 2026

Daily encrypted Supabase and R2 media snapshots now run through GitHub Actions with a dedicated read-only database login, private 14-day R2 retention and separate monitoring credentials. Health checks run every 15 minutes and fail on website/database failures, maintenance failures or overdue/incomplete backups. A GitHub-created archive restored into an isolated database and passed the database regression suite. Configuration, recovery instructions and live evidence are in [automated backups](AUTOMATED_BACKUPS.md). GitHub email notification settings and repository watching are enabled; mailbox delivery remains unconfirmed. This does not remove the remaining launch gates above.

## Mobile upload alignment, 11 December 2026

Photo upload selectors no longer inherit a 180-pixel row basis as empty height inside the vertical gift form. The upload status and help text follow the button compactly on every screen size. Shared image-upload buttons span the field at phone widths up to 600 pixels, retaining the existing custom icon, rounded styling, square crop, preview and validation behavior. The complete source/build check passed with 227 unit tests; both desktop and phone creator browser flows passed after the CSS change. Hosted verification is recorded in VERIFICATION.md.

## Signed-in live journey and edit completion, 11 December 2026

Real Google sign-in, account profile navigation, wishlist creation, cropped gift photos, optional prices, cash receiving details, synthetic payment QR upload, reordering, account designs/colors, publishing, public viewing, link copying and QR/Story downloads were exercised on the production site in desktop and phone-sized Chrome. Published pages were also checked at 320, 390, 768, 1280 and 1440 pixels without horizontal overflow or broken images. Downloaded wishlist and Story QR codes independently decoded to the correct public destinations. No real payment details or messages to other people were used.

Live testing caught an edit form resetting to its previous gift name after a successful save. Gift, wishlist-details and payment-details edit dialogs now close only on confirmed complete success, restore focus to their trigger and reopen with the saved values. Errors and partial photo/QR failures keep their recovery feedback visible. A follow-up keyboard check found React portal event propagation closing both nested dialogs on Escape; cancellation now stops at the active dialog. The changes preserve existing server authorization and publication behavior.

Verification: the complete source pipeline and production build passed with 227 unit tests, plus backup and maintenance tests. All six selected production-build browser scenarios passed across desktop/mobile, covering creator, account recovery and stale deletion flows. These automated scenarios use the disposable local backend. Production deployment and follow-up checks are recorded in VERIFICATION.md. Physical devices, actual social-app posting and Google branding verification remain separate acceptance gaps.

## Supabase plus R2 and guest sign-in action, 11 December 2026

Implemented a provider-selected media adapter and private Cloudflare R2 Worker. Supabase remains responsible for authentication and all business data/authorization. Gift uploads, imported photos, payment QRs, hidden event media, cleanup, backup and restore use the same provider. Public wishlist pixels move to Cloudflare while private previews and lossless PNG downloads retain app-side checks. R2 errors fail closed; deleted or expired attachments cannot remain available through a public bucket or CDN cache. No schema migration or feature entitlement change is required.

The alternative action on the Google sign-in page is now a centered, underlined text button, retaining its cancellation/return behavior and accessible touch target.

Deployed application commit `07b5806` through Railway deployment `99e0e62a-45ed-4b72-adb0-0bf302e2034c`. The private R2 bucket and Worker are active, with no paid Workers plan enabled. Final source checks, 224 unit tests, backup/maintenance tests, formatting, secret scanning, dependency audit and production build passed. Real local Worker/R2 integration, desktop/phone production-HTTPS creator flows, Google-only authentication flows and the database/media recovery drill passed. Live checks confirmed draft privacy, public Cloudflare image delivery, pixel-exact QR downloads and immediate deletion blocking followed by physical object cleanup. The live text action passed six responsive widths. Hosted CI run `48641818873` passed with invitations both enabled and disabled. This increment does not constitute full launch approval.

## Code delivered

### Inserted envelope Story card, 10 December 2026

The From me, with love card now extends into the envelope, with the existing pocket folds and heart seal painted in front of its lower edge. This replaces the separate floating panel and its repeated caption with one continuous letter. The original artwork is unchanged, the QR remains 480 pixels wide, and its full clear border sits above the pocket. The envelope remains inside the existing Story guides. The renderer supports a clipped artwork foreground without changing the other compositions. Verification is recorded in [VERIFICATION.md](VERIFICATION.md).

### Live Story layout audit, 10 December 2026

Downloaded all twelve designs from `wishfully.me`, both with normal birthday copy and with the maximum 36/120/100-character label/headline/note. All 24 PNGs were 1080 × 1920; independent QR decoding and four-module quiet-zone bounds passed against the existing 230/1740 Story guides. OCR and visual review placed branding and visible text inside the guides. Inspection also caught three internal overlaps: the Unwrapped tag covered the end of a long note, the Signed with love heart covered its right edge, and Make a wish placed the note against the yellow ribbon. Those note areas now fit clear of the artwork, with the poster QR panel slightly lower but still inside the bottom guide. QR sizes and the overall compositions are unchanged.

The source pipeline and production build passed with 159 unit tests. Final browser and deployment evidence is recorded in [VERIFICATION.md](VERIFICATION.md). Actual Facebook/Instagram posting and physical-device verification remain open.

### Story margin corrections, 10 December 2026

Moved the illustrated header rows below the preview’s top Story guide, raised QR panels with their codes and captions together, and shortened lower paper edges where needed. The envelope is now fully visible above the lower guide with its large QR on a separate letter insert. Bottom captions and the keepsake seal no longer overlap the reserved areas or header copy. All twelve designs retain their existing QR dimensions, artwork style, palettes and text customization. The five delivered HTML preview filenames use the same corrected compositions as the application renderer.

Verification: the source pipeline and production build passed with 159 unit tests, and both production Story browser scenarios passed across desktop/mobile. They exported all 144 design/color combinations and verified the complete QR modules and quiet zones. A visual contact sheet overlays the existing 230/1740 guides on every design. These are layout guides, not a guarantee for every social app’s interface. Real Facebook/Instagram uploads remain untested.

### Consistent management icons and live mobile flow, 10 December 2026

Gift, payment-method, wishlist-name and editor-footer management controls now reuse the existing custom rounded edit/delete icons. Dashboard edit/view/delete controls already used this system. Triggers retain accessible names, 44-pixel targets, focus restoration and action-specific tooltips; tooltips align to the available space on narrow gift rows. Live follow-up also corrected focus restoration after modal unmount and rightmost tooltip overflow at 320 pixels. Save, publishing, sharing and destructive confirmation actions keep explicit text. No authorization, data model or publication behavior changed.

Live testing exercised signed-in and account-free creation, name-only gifts, photo compression/upload, optional prices, cash receiving details with a synthetic payment QR, consent validation, publishing, public browsing, copied links, native sharing and personalized Story downloads. Responsive checks included 320- and 390-pixel widths. Downloaded Story and standalone QRs decoded to their intended public links; the synthetic payment QR decoded to its non-payment test payload. Physical iPhone/Android devices and actual social-app posting remain untested. Detailed checks and deployment evidence are recorded in VERIFICATION.md.

### Simpler creation and sharing, 10 December 2026

Implemented the approved UX audit while retaining the rounded Wishfully design, all twelve Story layouts, free quotas, expiry, publication privacy and deferred invitation/Premium scope. Create actions use consistent labels. The first page shows the name, expandable optional message and a concise limit/expiry notice; Continue to gifts opens the composer. Optional item details stay mounted while collapsed and reveal automatically for restored values or validation errors. Photo upload remains visible, Add gift stays reachable while scrolling its form, successful saves focus the saved gift, and direct Add another gift / Review and publish actions guide the next step. Published lists expose their public URL and a primary Copy link action ahead of the Story designer.

Optional cash receiving details and a payment QR can be submitted with a new cash gift. A service-only database wrapper composes the existing locked gift and payment writes transactionally, retaining consent, ownership, positive revision, quotas and expiration. Invalid QRs are decoded before mutation; storage failures preserve the saved gift and direct recovery to receiving details. Other payment methods can also attach their QR in one save. Payment data and files never enter the text-draft session storage.

Verification: the final source pipeline passed with 159 unit tests, 3 backup tests, 4 maintenance tests and a production build. All 30 applicable production Chrome browser cases passed across desktop and mobile; two invitation-only cases were skipped in wishlist mode. Formatting, dependency audit, secret scan and diff checks passed. The database suite verifies the new transaction alongside existing authorization, quota and concurrency boundaries. A hosted schema snapshot preceded the additive migration; the resulting hosted function is service-only. See VERIFICATION.md for evidence and the hosted workflow. Physical devices, real social-app browsers, usability participants and independent security review remain open. This increment is not public-launch approval.

### Approved Story collection, 10 December 2026

Replaced the six previous download layouts with the twelve approved concepts: eight illustrated designs and four minimal designs together in the existing gallery, without style tabs. Layouts use rounded Nunito typography, softer paper framing, the approved ribbon artwork and QR areas between 480 and 620 pixels on a 1080 × 1920 image. Existing custom labels, six palettes, keyboard selection, preview/download synchronization, optional text, reset, local setting retention and public-link sharing remain supported. Paper shadows scale with thumbnails as well as full-size exports.

The renderer still loads only when opened and uses the existing public QR endpoint. It draws directly to canvas with bounded, grapheme-aware text fitting. Only the QR image’s white backing is made transparent; black modules and the four-module quiet zone are retained over light paper, including rotated layouts. No HTML is generated from user labels, and no new service, database field or stored user image is added. The new static ribbon WebP is 244,314 bytes. Invitations and Premium remain hidden as before.

Verification: all source checks, 150 unit tests, 3 backup tests, 4 maintenance tests and a production build passed. The first production desktop/mobile run passed all four Story and appearance scenarios, covering 144 design/palette exports, full QR module/quiet-zone comparisons against the independently constructed public URL, personalized and overlong text, keyboard navigation, state retention, failed loads/retry and expiration. Independent OpenCV scans decoded all 72 desktop combinations both at original size and after resizing to 540 × 960 with JPEG quality 80. The final source checks/build and both desktop/mobile Story scenarios passed again after the thumbnail-shadow refinement, including another 144 exports. Deployment evidence is recorded in VERIFICATION.md. Physical-device and real Facebook/Instagram upload acceptance remain untested.

### Estimated-price wording, 9 December 2026

Standalone add/edit forms now say **Estimated price (₱, optional)**, with “Add a rough price, or leave it blank if you’re open to different options.” Appearance settings say **Show estimated prices**; autofill feedback and guides use the same wording. Public amounts still appear as **Around ₱…**. This is a copy change only: optional values, cash savings goals, existing data and invitation spending-budget filters retain their behavior. The earlier optional-budget entry describes the original implementation before this wording update.

Verification: production build, lint, formatting and diff checks passed. All six desktop/mobile wishlist-creation, account and Story-export browser cases passed with the updated accessible field label, including adding and clearing an estimated price.

### CI browser regressions, 9 December 2026

Fixed Story rendering on systems without Arial. The renderer now waits only for the bundled primary UI font, retaining the full fallback stack when drawing. Previously, loading Next's local Arial fallback could reject the entire render even when Nunito and every image were available. A browser regression deliberately installs an unavailable local fallback; it reproduced the failure before the fix and now checks all Story designs, palettes, QR pixels and recovery behavior.

The draft-restoration browser test now waits for guide navigation to commit before going back. The landing test follows the configured product mode: it checks the animated cash-gift demo in wishlist mode and both invitation previews plus envelope animation in event mode. No assertions, security checks or applicable scenarios were removed. CI's matrix runs both modes independently instead of cancelling a sibling job after a failure. Detailed results are in VERIFICATION.md and the repository's latest Verify workflow.

Hosted follow-up exposed a separate preview lifecycle race: a delayed native dialog close event could clear a newly reopened sample. Close-button, backdrop and Escape actions now update the controlled selection directly. A deterministic browser regression reproduces the old failure by closing and reopening within one task, then checks that the preview stays open, Escape restores focus, and Enter reopens it. Both product modes run this regression on desktop and mobile.

### Optional wishlist budgets, 9 December 2026

Standalone gift forms now use **Budget (₱, optional)**. A blank or cleared amount is stored as null, distinct from an explicitly entered zero, and produces no amount on the public gift card. Provided budgets display **Around ₱…**. Product autofill can suggest an amount, but clearing it prevents a later response from restoring it. Add/edit fields, editor summaries, appearance controls and guides use the same budget language. Cash goals remain optional; previous zero-goal records keep their existing behavior. Invitation/event price requirements are unchanged.

Migration `202612090002_optional_wishlist_budgets.sql` only removes the standalone price column's NOT NULL constraint. Existing amounts, bounds, service-only access, publication rules, revision checks and hidden-amount projections are preserved. It has been applied locally and to hosted Supabase.

Verification: all 150 unit tests, source checks, 3 backup tests, 4 maintenance tests and the production build passed. All six selected desktop/mobile production-browser cases passed, including blank creation, publication, budget addition and clearing, account ownership and Story exports. Existing database suites passed; the new optional-budget case passed after correcting its fixture's cover ID. Deployment and live verification are recorded in VERIFICATION.md.

### Homepage thumbnails in Facebook and Messenger, 9 December 2026

Facebook's Sharing Debugger initially reported that it had not fetched `https://wishfully.me/`. Fetching new information returned HTTP 200 and displayed the correct illustrated thumbnail. The live page already supplied its Open Graph tags in the HTML head, and crawler requests could fetch the 1200 × 630 PNG.

Corrected a separate cache-policy override: GET/HEAD requests to the exact generic `/share-image` route now bypass session refresh and retain public one-day caching. Personal wishlist previews, media and application pages still use private/no-store responses, and canonical-host redirects still run first. Added explicit PNG type and secure image URL metadata. The homepage image URL and pixels are unchanged.

Verification: seven focused SEO/cache tests, TypeScript, ESLint and the production build passed. Local standalone HTTP checks verified crawler head tags, GET/HEAD caching without cookies, the unchanged image hash and private 404 responses for unavailable personal images. Live deployment evidence is recorded in VERIFICATION.md. Facebook may retain previews in existing messages; refreshing its debugger does not prove delivery inside every Messenger client.

### Draft publishing, management layout and branding, 9 December 2026

- New standalone wishlists start as private drafts and require at least one gift before publishing. Existing shared links remain published through a backfill. Publication is revision-checked and safe to retry; expiration remains 30 days from creation and cannot be extended by publishing.
- The account dashboard separates drafts and published lists with custom rounded Edit, View and Delete icons, accessible names and focus/hover labels. The editor has direct action dialogs, a visible photo picker in both add/edit gift forms, and a clear publication panel before sharing appears. Manual photos take priority over imported product photos.
- Draft photos and payment QRs require server-verified owner access. Public pages, media, QR downloads and social previews remain unavailable until publication. No private editing credential is put into an image URL.
- Validation counters now update through React input events, fixing controlled text clearing after a validation error. Successful deletion redirects from the server after revalidation.
- The website logo uses a new transparent 3D W with a gift ribbon, matched to the existing gift/envelope illustrations, with the original rounded wordmark preserved. The browser icon uses the same W. Homepage social artwork remains unchanged.
- Local verification: 145 unit tests, 3 backup tests, 4 maintenance tests, source checks and production build passed. Database authorization, publishing concurrency, legacy compatibility and private-media tests passed. Six focused production-browser cases passed across desktop and mobile Chrome. Final deployment and wider regression results are recorded in [VERIFICATION.md](VERIFICATION.md).

### Product-link autofill, 8 December 2026

- Standalone item forms attempt public-metadata imports for approved Shopee PH, Lazada PH and TikTok Shop hosts and short links. Names, photos and clear PHP prices are editable; manual mode, failed imports, missing prices and unsupported links keep normal gift entry available. Price ranges and other currencies are not guessed. Cash-gift fields remain separate.
- The authenticated preview route runs independently of save actions, with cancellation, debounce, stale-response protection, per-IP/list limits, a 10-second network deadline and bounded memory caching. Server requests use HTTPS, exact retailer host checks, public-IP validation, pinned DNS addresses and revalidated redirects. No store cookies, user login, editing credentials or arbitrary-site requests are forwarded. Metadata is parsed without executing page scripts.
- Photos are bounded, decoded and re-encoded to WebP, then revalidated on save. Imported and manually uploaded images share the existing manifest/storage/expiry process. A failed photo attachment leaves the gift saved with actionable feedback. Failed gift submissions preserve manual values, imported previews and the automatic-details setting.
- Follow-up live testing found Lazada's price in embedded product JSON rather than its incomplete JSON-LD offer. That format is now parsed as data without executing scripts, with matching product/SKU IDs, explicit PHP currency and unambiguous variant checks. A real LEGO listing autofilled ₱1,850.00 from only its URL, saved 185,000 centavos and displayed the same price publicly. All 103 unit tests and the production build passed.
- Live availability remains limited: Shopee supplied no usable metadata and TikTok returned a security-check page. Missing or ambiguous prices stay manual. No challenge bypass or paid API was added. Full retailer coverage is not claimed.
- Verification is recorded in [VERIFICATION.md](VERIFICATION.md). Production hosting/provider acceptance, physical mobile browsers and retailer-authorized data integrations remain external work.

### Product links without a protocol, 8 December 2026

- Gift forms now accept bare retailer addresses and add HTTPS before custom constraint validation, including Enter-key submission. The server applies the same normalization independently. The field keeps its URL keyboard and the existing visual design.
- Paths, query strings and fragments are retained. Full HTTPS links and optional blank links continue to work; explicit insecure/executable schemes, invalid text and credential-bearing standalone links remain rejected.
- Chrome verified Enter-key creation with a bare Shopee address, saved normalized values, inline invalid-link feedback and recovery through a button submission using a bare Lazada address. The 70-unit-test source check and production build passed. This browser check uses synthetic local data, without visiting the retailer links.

### Automatic photo compression, 8 December 2026

- Standalone gift photos are compressed on the device before upload with a 20 MiB source limit, 20-megapixel decoded limit, proportionate resizing, a bounded 450 KiB target and before/after size feedback. Payment QRs bypass this path. The shared custom file control aborts stale selections and resets safely; originals cannot be submitted while preparation is running.
- Server decoding, metadata removal, authorization and storage caps remain enforced. Detailed photos get bounded adaptive resizing before a size rejection, and small photos are no longer enlarged.
- Verification: all 69 unit tests, three backup tests, source checks and production build passed. Chrome uploaded a 16.5 MiB original as 52 KB; the stored WebP was 49,004 bytes at 1000 × 1000 with no EXIF/ICC metadata. Invalid and oversized selections were rejected, and a subsequent valid selection recovered. QR pixel preservation is covered by the server unit tests. Physical-device verification remains open.

### Sticky wishlist sharing, 8 December 2026

- The wishlist sidebar sticks below the editor tabs in the desktop two-column layout, with bounded scrolling for expanded settings on short viewports. The stacked phone layout remains in normal page flow. Story creation, sharing and settings keep their current design.
- Chrome verification covered 1680 × 757, 1024 × 600 and 390 × 844 viewports. The rail stayed at 72 pixels with the tabs ending at 50 pixels across scroll positions. Both settings sections could expand, keyboard focus reached the bottom save action, the Story dialog remained within the viewport, and the phone layout had no horizontal overflow.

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

Strict TypeScript; runtime schemas; shared form/domain helpers; SQL row-level and column permissions; service-only guest endpoints; cryptographic bearer tokens stored as hashes; AES-GCM recovery payloads; keyed email lookup; server-side session TTL; atomic quotas/quantity writes; idempotent payment settlement; versioned event/layout editing; image decoding/re-encoding; nonce CSP; no-store/private headers; server-authenticated, explicitly allowlisted administrators; redacted application errors.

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

## UI and UX audit fixes, 7 December 2026

Implemented the functional and layout findings from the UI/UX review. The lower motion in this first pass was incomplete; the correction below supersedes its animation treatment. Creation now restores the wishlist name and message within the same browser tab and clears that draft after successful creation. Switching between item and cash-gift tabs retains item-specific values. Invalid fields display associated inline feedback with stable accessible names, descriptions and focus; server failures move their feedback into view without discarding submitted values.

The editor now has persistent Add/Share navigation, a collapsible addition form and compact gift rows. Cash gifts lead directly to receiving details, including when the new gift reaches the item limit. Unfinished cash gifts have a clear receiving-details action. Descriptions and buying/sender preferences have distinct labels and examples. Capacity messages state the actual limit. Signed-in alternatives describe account-owned creation accurately. Shared action variants distinguish primary, secondary and destructive operations. Account, reporting, login and wishlist fields share the same styling and 12px control radius. The first pass mistakenly added light logo backgrounds; the correction below supersedes that treatment.

Public wishlists and standalone samples now use the same responsive gift-card component, including cash-gift disclosure styling. Sample photos request an appropriate image size and the sample close control stays reachable while scrolling. Native Share appears only when available; Copy remains available. The homepage has an accessible mobile menu with My wishlists and the other navigation links.

The hero header fades its full-width surface before the artwork reaches it. Navigation remains readable on compact light surfaces, and the artwork leaves room for it. Lower cards now demonstrate an item, its store details, a receiving QR and sharing, using short, staged animation. Entrances use shorter travel and overlapping timing. Motion respects reduced-motion and pause states. The original palette, type, artwork and hidden invitation/Premium scope remain.

Verification is recorded in the matching dated entry in VERIFICATION.md. This is a local implementation, not a public deployment or release approval. Provider setup, physical iPhone/Android and Safari testing, independent security review and the existing deployment gates remain open.

## Transparent logos and complete lower motion, 7 December 2026

Removed the cream logo chips from the homepage and shared application header. The homepage mark uses two coincident text layers clipped at the actual artwork edge, preserving contrast without a background or an intermediate grey colour. Footer branding remains unboxed. A decorative spark now clears the logo area on phones.

Revisited the reference’s full lower sequence. The two wish cards now run twelve-second, three-part demonstrations while visible: item/photo, exact details and store link; cash wish, receiving details and sample payment QR. These repeat with overlapping transitions and progress tracks, rather than stopping after their entrance. Preview actions remain visible and operable throughout. Sample QRs remain explicitly non-payment examples.

The three-step heading and inline heart have independent dimensional motion. Feature cards have staggered entrances with moving artwork and arriving notes. Fact rows combine artwork, settling labels, line reveals and the existing factual count. The four occasion photos retain their automatic transitions and manual controls. FAQ rows enter in sequence and open with their existing height transition; pointer focus no longer snaps the row during a click. The closing sculpture now uses independently timed layers, and the footer enters with the rest of the composition.

A shared visibility observer suspends loops offscreen. Page controls in the desktop navigation and mobile menu pause automatic motion without covering content. Keyboard focus pauses the demos; dialogs and background tabs suspend them. Reduced motion and the server-rendered fallback show a readable static example. Layout fixes keep all demo states and the sharing card within 320px screens. No animation dependency, icon library, business-rule change or migration was introduced. Invitation and Premium scope remains preserved and hidden.

Verification: the complete code check and production build passed, with 33 unit tests, three backup tests and fourteen desktop/mobile homepage browser cases. Logo/navigation layouts were checked at nine widths, and every demo phase was inspected at desktop and narrow-phone widths. Evidence and limitations are recorded in the matching entry in VERIFICATION.md. This corrects the prior completion claim; it is not a claim of identical 3D rendering or physical-device performance.

## Remove play and pause controls, 7 December 2026

Removed the play/pause buttons from the hero artwork, desktop navigation, mobile menu and celebration photos at the user’s request. Deleted their unused state, props and CSS. Automatic animation, occasion tabs and the next-celebration button remain. Reduced-motion preferences, offscreen suspension, focus handling and dialog/background-tab suspension are retained. This supersedes the previous entry’s visible pause controls. Verification is recorded in VERIFICATION.md.

## Complete end-to-end verification, 7 December 2026

All twenty applicable desktop/mobile Chrome scenarios passed against fresh production builds: eighteen for the wishlist-only launch and two for the preserved invitation flow. Coverage includes real local wishlist creation, images and cash QR uploads, account linking and recovery, the 10-to-20 allowance, public/private access, deletion, landing interactions and invitation RSVP/reservation ownership. No implementation fixes were needed. Temporary fixtures were cleaned, with unchanged before/after IDs for existing records and users. The final build and development preview remain wishlist-only, and the temporary test server was stopped. See VERIFICATION.md for exact scope and remaining platform/provider limits.

## Downloadable wishlist Stories, 7 December 2026

Added “Create a Story image” to the anonymous/account editor and public wishlist sharing area. Creators and visitors can choose Gift wrap, With love, Celebration or Merry wishes, preview the result, and download a 1080 × 1920 PNG for Facebook or Instagram Stories. Each design uses the current wishlist name, existing Wishfully artwork and only the public wishlist QR. Per the clarified scope, cash payment QRs stay inside the wishlist and have no separate Story designer. Existing plain wishlist/payment QR downloads remain available.

The renderer loads only when opened and generates images on the device. It adds no stored media, database fields, service credentials or dependencies. The existing QR endpoint checks public availability and encodes the configured public URL; editing credentials and payment details are never passed to the renderer. Expiration and deletion still apply to the destination of downloaded QRs. The dialog offers custom visual radio choices, keyboard selection, focus restoration, retry feedback and a public-link copy option for Story link stickers. Long names wrap without truncation, and obsolete renders/object URLs are discarded on selection changes or closure.

Verification: the full code check and production build passed, along with six desktop/mobile Chrome browser scenarios covering Story exports, anonymous wishlist/cash QR use and account linking/recovery. All four exported QRs preserved the server QR pixels exactly. Independent scans passed after resizing and JPEG compression; 320px, 390px and desktop layouts plus a 120-character unbroken name were inspected. Details and evidence are in VERIFICATION.md. Real Facebook/Instagram uploads and physical iPhone/Android download flows remain untested. Invitation and Premium scope remains hidden; this is a local delivery, not a public release approval.

## Redesigned Stories and personal labels, 7 December 2026

Replaced the initial four flat compositions with layered gift stationery, a love letter, a celebration ticket and a Christmas postcard. Each uses the established dimensional artwork, a different arrangement of paper, larger typography and an upright QR with a protected quiet zone. Shared canvas drawing helpers keep typography and QR treatment consistent across layouts.

Added editable occasion labels (36 characters), a Story headline (120) and a personal note (100), plus occasion suggestions, optional-label hiding and reset. Blank headlines fall back to the original wishlist name. Text fits its reserved area without truncating long words or breaking emoji. Changes stay through design switches and dialog reopening within the current page, without modifying the underlying wishlist or adding storage. Rendering is debounced and cancels obsolete results; downloading stays disabled until the preview matches the latest settings. Label edits reuse the loaded QR instead of requesting it again.

The designer now has a persistent desktop preview, a fixed download area, a mobile preview shortcut, stable accessible field names and scroll clearance around the header/footer. Six applicable desktop/mobile Chrome scenarios passed on the final implementation, including personalized downloads, presets/reset, empty/maximum-length text, unchanged wishlist data and existing anonymous/account flows. The full code check and production build passed, and all 24 independent scans of production exports decoded the public wishlist URL after full-size and compressed/resized processing. See VERIFICATION.md for evidence and remaining device/platform limits.

## Clearer wishlist sharing controls, 7 December 2026

Reorganized the editor and public sharing controls into one reusable component. Copy link and Share occupy equal columns, Story creation has its own full-width row, and preview/QR download are grouped as quieter links underneath. The QR thumbnail sits beside a shorter privacy note. Copy feedback is a compact text message and does not change button widths. When native sharing is unavailable, Copy fills the row. The Story designer retains its existing controls and personalization.

Verified at 320px, 390px, 768px, 1024px and 1440px, including copied feedback, public URL payloads and Story focus restoration. The full code check/build and all four relevant production desktop/mobile browser scenarios passed. Evidence and scope are in VERIFICATION.md.

## Saved-list prompt and launch visual audit, 7 December 2026

Replaced the creation screen's cream saved-wishlist notice with a compact divided row: context label, wishlist name and Continue editing action. The editing destination and accessible link name are unchanged. No persistence, authorization or item-limit behavior changed.

Reviewed 31 launch page states at desktop and mobile widths. Remaining generic-looking treatments are documented in [UI_VISUAL_AUDIT.md](UI_VISUAL_AUDIT.md), including oversized no-photo gift placeholders, the account-linking notice, pink empty/unavailable panels, the public sharing wrapper and authentication hierarchy. These are findings, not implemented redesigns. The approved landing and Story direction remains intact. The full code check/build and both relevant desktop/mobile wishlist regressions passed; see VERIFICATION.md for evidence and scope.

## Wishlist and Story color customization, 7 December 2026

Added six coordinated palettes: Wishfully, Ocean, Sage, Lilac, Sunshine and Clay. The anonymous and account editors expose Wishlist colors with a live preview and explicit save action. The public list's heading, accents and supporting surfaces use the saved palette. Existing lists default to Wishfully. The palette remains through account linking and is included in account data exports. Gifts, QR URLs, expiry and ownership behavior are unchanged.

The Story designer now combines its four existing layouts with all six palettes. Design thumbnails, preview and downloaded PNG update together. Each Story starts with the saved list color and allows a separate local override that survives design/text edits and reopening within the current page. It cannot change the owner's list. Existing artwork and uploaded photos retain their original colors; the QR remains black on white with unchanged pixels and quiet zone.

The shared custom palette control supports keyboard radio navigation, visible labels and selected/focus indicators. Theme IDs are allowlisted in server validation and PostgreSQL. The service-only write locks the parent row and checks the expected revision and lifecycle; authorization uses the existing anonymous/account editor boundary. Migration `202612070003_wishlist_themes.sql` is applied locally and is required before deploying this code. No new dependencies, provider keys, uploaded media or paid gates were introduced. Invitation and Premium scope remains hidden. See VERIFICATION.md for the local validation and device/provider exclusions.

## Story style families, 7 December 2026

Added Illustrated, Minimal and Formal choices to the existing Story designer. Illustrated keeps all four previous layouts. Minimal offers Essential and Color note; Formal offers Classic and Fine frame with serif headings. The eight designs combine with all six palettes for 48 options. Style changes preserve personalized text and colors, and reopening the designer in the same page preserves the chosen layout. Custom semantic radio controls support keyboard navigation.

The new layouts share the existing text-fitting, rendering and public QR pipeline. They do not add database fields, media storage or network services. QR pixels, payment-QR isolation, expiry and editing authorization remain unchanged. Adjusted selector specificity so global form-label styles cannot misalign the style and palette controls. The shared transparent brand component is integrated into the landing and application headers and footers.

## Updated Wishfully brand icon, 7 December 2026

After completing the Story style choices, replaced the bow-topped logo symbol with a simpler dimensional lowercase w. The burgundy wordmark and blush/coral/yellow illustration palette are retained. The transparent master is saved in `../wishfully-brand/wishfully-logo-section-style-v3.png`, with the generation prompt beside it. The website uses `public/brand/wishfully-logo-v3.png` through one shared `BrandLogo` component. The previous working website image was removed; earlier design masters remain outside the application.

Landing and application headers and footers now share the same logo. The homepage retains its white contrast version over the animated artwork, with no backing panel. Mobile sizing and header actions keep a gap at 320px. Next Image handles responsive delivery, while the containing home links retain their accessible names. No domain, authentication or wishlist lifecycle behavior changed.

## Rounded website typography, 7 December 2026

Replaced the system sans serif with self-hosted Nunito throughout the website. The family follows the rounded character of the generated wordmark, with 800-weight main headings, 700-weight section/card titles and lighter body/form text. Updated landing copy, illustration captions, the shared app shell, wishlist cards, forms, guides and designer controls. Existing colors, layouts, logo artwork and motion remain.

The root layout loads one 101 KB variable WOFF2 through Next Font with a metric-adjusted fallback. The font includes the peso symbol and accented names. Full license and provenance are kept with the font assets. No font-provider calls or new package dependencies are required at runtime. The social-preview endpoint embeds local static 400/800 TTF instances; the production output traces both assets. Story rendering waits for the document font before measuring/drawing text, then uses the same resolved family for thumbnails and downloads. Formal Story designs retain their intentional serif headings. Wishlist data, authorization, pricing limits and expiry are unchanged.

The code checks, production build and all 20 relevant desktop/mobile Chrome regressions passed. Visual evidence covers desktop and 390px/320px pages, forms, public lists and Stories. Exported QRs retained their pixels and remained scannable after simulated compression. See VERIFICATION.md for the exact scope and remaining device/platform gaps.

## Restored artwork and unified Story gallery, 7 December 2026

Restored the six original geometric artwork assets and their previous corner/shadow treatments, undoing the experimental softening. The rounded self-hosted Nunito font remains active throughout the website and Story renderer, as requested. The existing logo is unchanged.

Removed the two Formal Story designs and the style-family selector. All six remaining designs are available together in one gallery with three desktop columns and two phone columns. Essential now has centered rounded typography, warm paper and a centered QR. Color note has a bold accent field, left-aligned typography and a light lower QR panel. All six palettes, custom labels, text retention, downloads and public-only QR behavior remain. The obsolete Formal rendering path, serif option and tab styling were removed. No backend rules, storage, migrations or dependencies changed.

Verification passed: TypeScript, lint, boundary and custom-control guards, unused/duplicate checks, production build, and both production desktop/mobile Story browser scenarios. The tests verify all 72 layout/palette exports, exact QR pixels, dimensions, keyboard traversal across the unified gallery, removal of Formal controls, local settings retention, retries and expired-list rejection. Production visual checks covered 1440px, 768px, 390px and 320px, plus long text in both Minimal layouts. See VERIFICATION.md for evidence and remaining limits.

## Rounded illustration edges, 8 December 2026

Edited all six existing decorative illustrations to soften sharp corners and tips while retaining their original design: envelope, gift, open heart, links, calendar and badge. These are built-in image edits from the original assets. The website uses transparent WebPs at the previous dimensions (three 1200px assets and three 512px symbols), totaling 580,494 bytes. Before/after comparisons, PNG masters, optimized files and exact prompts are preserved in `../wishfully-artwork/soft-edges-v2`.

A shared `brandArtwork` map serves every application and Story consumer from `public/artwork/soft-edges-v2`. Versioned paths refresh image caches without changing image-optimization permissions. The old deployed raster copies were replaced, with original backups retained outside the app. SVG and canvas decorative stars share a lightly rounded path. Paper props use modestly rounded corners with unchanged shadows. Nunito, logo, colors, composition, animation timings and functional controls are unchanged. No data, permission, provider, migration or dependency changes were introduced.

Verification and the production image-delivery correction are recorded in the latest VERIFICATION.md entry. Existing external release gates remain open.

## Rounded interface icons, 8 December 2026

Applied small curved corners to all 14 original interface glyphs and the shared CSS dropdown/disclosure arrow, matching the rounded illustration edges without changing the icon family. Existing filled geometry, colors, folded-paper details, viewBox and display sizes are preserved. This is a static SVG geometry update. The renderer's accessibility attributes, control labels, interactions and hit areas are unchanged, with no runtime helper or dependency added.

The shared CSS arrow now comes from `public/icons/chevron-rounded.svg`; the previous deployed file was replaced. Icon previews show the original and updated shapes and their actual UI sizes. Verification evidence and scope are recorded in VERIFICATION.md. The established external release gates remain open.

## Security tests and code cleanup, 8 December 2026

Reproduced and fixed two Medium security issues: the unrestricted local image optimizer could keep serving a cached upload after its list was blocked, and a deletion authorized before account linking could commit after that linking transaction. Image optimization now accepts bundled artwork only. Deletion passes the server-authorized revision into a required, row-locked SQL check. The obsolete deletion signature is removed and the existing trigger owns tombstone recording. Migration `202612080001_wishlist_delete_revision.sql` is applied locally and must accompany this app release.

Added application throttling and bounded input validation to the preserved password authentication/reset/change actions. Shared email and wishlist feedback helpers remove repeated validation logic. Updated the security model for current 10/20 quotas and verified account linking. CI now builds after local configuration and tests production browser output; HTTP tests support a guarded loopback preview origin. Current design, Story options, cash gifts and hidden invitation/Premium scope are preserved.

Verification passed: 40 unit tests, three backup checks, all 13 database groups, both production HTTP modes, 24 launch browser cases and four events-enabled browser cases. Two invitation-only cases were intentionally skipped in the launch run. Both production builds passed, with wishlist-only restored. Dependency/secret scans passed; no configured server secret was found in the inspected browser/public assets. Existing fixture IDs matched before/after. Details, findings and deployment requirements are recorded in `../security_best_practices_report.md`. Hosted CI, production infrastructure/provider checks, physical devices and independent review remain open.

## Google sign-in and email-code removal, 8 December 2026

Google is the primary sign-in on the wishlist and preserved event login pages. Removed the email-code form, `/login/code`, send/verification actions, encrypted email-challenge helper and custom OTP templates. Existing password login and recovery remain available. Anonymous creation and guest browsing remain unchanged. The Google button fills the sign-in column with centered content, keeping its official logo proportions and a 52px touch target. Only this branded control uses locally hosted Google Sans; Wishfully's rounded typography and illustrations remain unchanged.

Authentication uses the installed Supabase SSR PKCE implementation, a server-side start action, a canonical callback, and an encrypted ten-minute HttpOnly/Secure/Lax attempt cookie binding the flow ID and chosen wishlist. Cancellation, expiry, callback failure and sign-out cannot silently claim a different list. A successful claim uses the existing verified-account and database ownership boundaries. Server-derived destinations are fixed; provider messages and callback `next` values do not become redirects or visible errors.

Verification passed: 60 unit tests, three backup tests, type/lint/format/boundary/control/unused/duplication checks, Gitleaks and production builds in both launch and deferred-event modes. Ten distinct launch desktop/mobile cases passed across the focused runs; six event-enabled cases passed. Launch HTTP isolation and lifecycle checks passed. The full-width login layout was inspected at 320px, 390px and 1440px with no horizontal overflow. See the dated evidence in VERIFICATION.md.

Google credentials have not been supplied or activated. Follow [Google sign-in setup](GOOGLE_SIGN_IN.md), configure Supabase and Google redirect allowlists, then enable `ENABLE_GOOGLE_AUTH`. Local browser tests intercept the external provider refusal and exercise real PKCE creation/callback handling; unit tests cover successful session exchange and routing. Existing account ownership is verified end to end using real local password sessions. Live Google signup, returning-user login, deployed identity linking and physical/in-app mobile browsers remain unverified. No public deployment occurred. This increment supersedes earlier email-code setup instructions and evidence; preserved Premium scope is unchanged.

## Local Google provider activation, 8 December 2026

The Google Cloud project and local Web OAuth client are configured. Google remains in testing mode with the owner account allowed. The local backend reads credentials from ignored `supabase/.env.local`, and the application enables its Google button. Tracked configuration keeps the provider disabled for clean checkouts and CI, with exact local application callbacks and intact nonce/email checks.

Real Google sign-in in Chrome completed account selection, basic profile/email consent, Supabase authentication and the application's PKCE callback, then opened My wishlists. Local Supabase restarted without resetting data. Existing wishlist, image, tombstone and event IDs were preserved; the successful login intentionally created one Google account. No deployment, public OAuth publication or billing activation occurred. The earlier credential-pending statement applies now to production only. See GOOGLE_SIGN_IN.md for local restart instructions and the remaining hosted checks.

## Visible text-length validation, 8 December 2026

Added a shared text field with live character counts, accessible inline errors and retained overlong pasted text. Launch wishlist titles/messages, gift names/descriptions/preferences/store links, receiving-method details, reports and Story labels use the shared limits. Required text rejects whitespace-only values. Counters match Zod and PostgreSQL Unicode code-point counting and trim outer whitespace. Form resets, saved drafts, server-error restoration and controlled product autofill update counts and validity. Story rendering and downloads reject overlong labels instead of truncating them. Existing numeric limits, design, database schema, quotas and hidden invitation/Premium scope are preserved.

Verification: the full source-check pipeline, all 123 unit tests, three backup tests, production build, repository formatting and diff checks passed. Chrome verified blocked overlong titles/descriptions, successful correction and saving, disabled Story downloads for overlong labels and successful reset. The synthetic wishlist was removed and existing wishlist/image/tombstone records were preserved. No public deployment or hosted Supabase setup occurred in this increment.

## Customizable public wishlists and amount visibility, 8 December 2026

Redesigned public wishlists around a compact personal introduction, existing rounded Wishfully artwork without product photos in the hero, borderless gift entries and a quieter sharing area. Gallery and List remain responsive. Mixed lists use the existing keyboard-accessible ChoiceTabs component for All wishes, Gift ideas and Cash gifts; the category bar sticks while browsing. Single-type lists avoid duplicate filters, and long descriptions expand on demand. Minimal removes decorative cover artwork. No generated assets or new dependencies were added.

The editor's Customize wishlist dialog previews the exact public components and saves three cover choices, six palettes, two layouts and independent product-price/cash-goal visibility switches. Both switches default to visible. Hidden amounts remain in the owner projection and account export, while the public database projection replaces them with null. Appearance and visibility updates retain authorization, row locks, revision checks, expiry and quotas. Legacy setters cannot change amount visibility. Two additive local migrations, `202612080002_wishlist_appearance.sql` and `202612080003_wishlist_amount_visibility.sql`, are required with this release. Stories keep their separate designs and use the saved palette by default.

The full check pipeline passed with 130 unit tests, three backup tests and a production build. Database checks passed all 36 cover/palette/layout combinations, independent visibility states, owner/public projection differences, unauthorized writes, stale/concurrent saves and lifecycle checks. Chrome verified saved public appearance, live preview/reset, phone layouts and independent amount hiding. Image frames now constrain the image's size directly, fixing intrinsic grid sizing that clipped square and portrait photos. Desktop Gallery/List and 390px mobile checks confirm complete images within their frames and no horizontal page overflow. Final screenshots and detailed limits are recorded in VERIFICATION.md.

## Hosted Supabase foundation, 8 December 2026

Created `wishfully-production` in Singapore (`ap-southeast-1`) on the existing Free organization. The user submitted the initial database credential. The CLI is linked to this project; all 27 repository migrations through `202612080003_wishlist_amount_visibility.sql` are applied. Schema snapshots were saved before and after migration. All 25 public tables have RLS enabled. Both media buckets are private and WebP-only; wishlist media has a 512 KiB stored-object limit. Hosted read-only checks confirmed service-only wishlist access, safe missing-list handling, denied anonymous table/RPC reads and an empty production wishlist table.

Production keys and distinct encryption/maintenance secrets are in ignored, mode-0600 `.env.production.setup`, which Next.js does not load automatically. Local development remains on local Supabase. Hosted Auth requires email confirmation, secure email changes, recent authentication for password changes and at least 12-character passwords. Magic-link/email-OTP login is disabled. Google remains disabled in production pending the final callback/domain configuration; local Google testing continues separately.

The intended `wishfully.me` domain is not registered. Hosting, HTTPS origin, Google production OAuth, scheduled cleanup, production recovery email, operator/privacy details and deployment verification remain pending. No public website was deployed and no paid plan was enabled. See OPERATIONS.md for resuming setup.

## Railway trial hosting, 8–9 December 2026

The application is now deployed at `https://wishfully-web-production.up.railway.app` in the private `wishfully-production` Railway project. The web service runs one Singapore replica with HTTPS, a startup health check and the hosted Supabase configuration. Runtime secrets were transferred through CLI stdin, outside image build arguments. The Docker image now includes public artwork and the launch feature flag. Nested environment files and local/test artifacts are excluded from Docker and Railway uploads.

A separate Singapore maintenance service runs every five minutes, authenticates the existing cleanup endpoint, checks its heartbeat and exits. It has no public domain and only the two variables it requires. Its first scheduled run succeeded at `2026-12-08T16:00:23Z`. The new dependency-free runner rejects unsafe origins, refuses redirects, bounds execution to 90 seconds and keeps errors free of credentials. Four focused tests cover its success and failure behavior and are included in the source-check command.

The deployed homepage, creation form, artwork and guest wishlist return successfully. Missing authentication is rejected by the job/health routes, invitations remain unavailable, and search indexing stays off. A live proxy test verified that forged forwarding headers do not choose the rate-limit bucket. Chrome verified anonymous creation, gift editing, client photo compression, private storage and public image rendering, plus the Story designer preview. Guest HTML did not expose the editing link or credential. The temporary wishlist and image were removed; the public page renders the unavailable state, the image and QR routes return 404, and the deletion ledger remains intact. The complete source-check command and production build passed after adding the maintenance runner.

This completes trial hosting setup, not public launch approval. Production Google sign-in, registration of `wishfully.me`, operator/privacy details, production recovery email, monitoring/backup policy and physical-device acceptance remain open. No paid plan was purchased. The preview currently supports the account-free flow; account expansion still depends on activating production Google sign-in. See OPERATIONS.md and VERIFICATION.md for settings, checks and limits.

## Live Google sign-in activated, 9 December 2026

The user approved reusing the old default Google Cloud project `green-reporter-392023`, now **Wishfully Production**, and the required policy/access changes. Created **Wishfully Production Web** with the exact live Railway origin and hosted Supabase callback. The audience is External / In production with only OpenID, email and basic profile scopes. The local development project/client remain unchanged. No project deletion, support request or paid service was needed.

Hosted Supabase has Google enabled with the generated credentials stored only in provider settings, nonce checks retained and email required. Its Site URL and two exact app callbacks use the live Railway origin. `ENABLE_GOOGLE_AUTH=true` is deployed to the web service and reflected in the private production configuration. Railway deployment `fe190e21-5666-433e-ae76-1a0cbbc4d41b` succeeded. No application source changes or database migrations were needed.

Live Chrome tests passed first-time signup, sign-out, returning login and session persistence after reload. The provider endpoint confirms Google enabled and signup available; the protected application health check returned healthy. All 24 focused authentication unit tests passed. This does not establish all-account or mobile readiness: anonymous-list claiming, existing-password identity linking, other accounts, cancellation/expiry/tab cases and physical/in-app browsers still need hosted acceptance checks. Google currently displays the Supabase hostname; custom-domain/brand verification, operator details, recovery email and operational release gates remain open. See GOOGLE_SIGN_IN.md and VERIFICATION.md.

## Custom domain connected, 9 December 2026

The user registered `wishfully.me` at Spaceship. Railway now serves it over valid HTTPS at port 3000, using the registrar's apex CNAME flattening and Railway ownership-verification TXT record. Web and maintenance origins, Supabase Site URL and exact callbacks, and Google's existing client origin/branding links all use `https://wishfully.me`. No credentials or paid hosting plans changed.

The previous Railway hostname redirects GET/HEAD navigation to the canonical origin, preserving path/query and preventing Google sign-in from starting with cookies on the wrong hostname. Old-host writes return 421 without replaying submitted bodies. The behavior is production-only and opt-in through `LEGACY_APP_HOST`; the trusted destination comes from configuration, not forwarded headers. Existing preview sessions need a new sign-in.

Web deployment `923b5e10-5191-47d0-a04b-9f3133baf97f` and maintenance deployment `883b769b-92e0-41a2-bd8c-4b85ffab9a2e` succeeded. Chrome verified the new HTTPS homepage, Google login and persistent account access after reload. Live HTTP checks verified canonical metadata, privacy/creation pages, protected health, hidden invitation routes, old-link redirects and rejection of old-host writes. Scheduled cleanup completed and verified its heartbeat. All 134 unit tests, three backup checks, four maintenance checks, source checks and production build passed. Remaining public-launch gates and Google branding verification are unchanged. `www.wishfully.me` is not configured.

## Illustrated social preview, 9 December 2026

Replaced the generic CSS gift graphic with a new rounded wishlist-and-gift illustration, generated with the built-in image generation tool. The 1200 × 630 image uses the existing Wishfully logo, real Nunito typography, the current headline, gift-and-cash copy and `wishfully.me`. The shared image is generic and never includes personal gifts or payment information. No website layout or authentication behavior changed.

The `/share-image` route is prerendered at build time. Open Graph and Twitter metadata use a dated image URL to distinguish it from the previous preview. The composed PNG was visually inspected; TypeScript, ESLint, all three SEO tests, the production build and diff checks passed. Live deployment evidence is recorded in VERIFICATION.md when completed.

## Personal wishlist link previews, 9 December 2026

Public wishlist metadata now points to `/wishlists/[slug]/share-image`, showing “Here’s my wishlist,” the saved title, and the same six palettes used by the page and Story designs. Palette definitions have a single shared domain source. Titles wrap within the image, including long names and emoji. The existing homepage PNG and its metadata URL are unchanged.

Each request checks public availability and a bounded request rate before rendering only the title and theme with bundled artwork. Product photos, message text, payment details and private editing credentials are not passed to the renderer. Query parameters cannot replace the title or palette. Image responses prohibit shared caching and indexing, and unavailable lists return 404. A title/theme-derived version changes the metadata image URL when those saved values change; messaging platforms can still retain previews they already copied.

The full check pipeline passed: 139 unit tests, three backup tests, four maintenance tests, source controls and the production build. Standalone-server HTTP verification exercised all six palettes, saved metadata changes, accented names and emoji, 120-character titles, invalid/expired/blocked/deleted links, and a byte-for-byte comparison of the unchanged homepage image. The synthetic local wishlist was removed. Railway deployment 3d4bd1cc-d77f-4f74-82cd-144397bd3f96 is live, and the same six-width checks passed on wishfully.me. Detailed evidence and the separately running hosted CI workflow are recorded in VERIFICATION.md.

## Unwrapped and Tied with a bow social previews, 10 December 2026

Implemented the approved matte illustration revisions: Unwrapped for the generic homepage image and Tied with a bow for published wishlist links. Shared previews use the saved public title and one of six existing palettes. The current W mark, wordmark, rounded Nunito, colored paper thickness and stippled shadows follow the second-section illustration family. The ribbon is the approved transparent v3 artwork. Text stays separately rendered and fits the paper, including 120-character titles. Homepage and personal image URL versions are updated.

The shared renderer only accepts the public title and theme. Personal messages, gifts, payment details and editing credentials remain excluded. Existing publication/expiry/moderation checks, rate limits and private/no-store headers remain in place. The homepage remains a build-time image with public caching. No database migration, new dependency or change to Story designs is required.

Verification: `npm run check` passed, including 162 unit tests, three backup tests, four maintenance tests, TypeScript, ESLint, architecture/custom-control checks, unused-code checks, zero detected source duplication and a production build. Formatting, secret scanning and diff checks passed. Four desktop/mobile production-browser cases passed with installed Chrome, covering creation, gifts/photos/cash, publishing, editing/deletion, guides and the image route. The first browser attempt had no bundled Chromium executable; the supported installed-Chrome rerun passed.

Scoped local production-server verification covered the homepage PNG/cache metadata, private drafts, publication, all six personal palettes, saved title changes, emoji, literal markup, 120-character titles, ignored query overrides and deletion returning 404. Generated images were visually inspected, including a six-palette comparison. Only the synthetic verification wishlist was removed. Deployment and hosted checks are recorded separately; this increment is not a blanket launch-readiness claim.

Railway deployment `1bb1eeb4-74f7-4c75-80af-95f49c37f2e5` succeeded for commit `5699730`. Live Facebook-crawler requests verified the versioned homepage metadata and public PNG cache, private draft rejection, publication, all six saved palettes, title updates, long/Unicode/literal-markup titles and ignored query overrides. The temporary production wishlist was deleted through the normal application RPC, after which its preview returned 404. The deployed homepage image was also visually checked in a browser. Hosted CI is recorded separately from these live origin checks.

## Navbar logo clipping, 10 December 2026

Removed clipping from the outer BrandLogo wrapper and placed the W mark above the wordmark's separate crop. This preserves the existing artwork and dimensions while preventing the icon's edge from being trimmed or covered by the overlapping wordmark layer. The wordmark's own crop remains bounded. Shared navigation and footer consumers receive the same correction.

Verification: local browser inspection confirmed the full mark, ESLint/custom-control checks and the production build passed, and both desktop/mobile production-browser navigation cases passed through the illustrated-header transition. No new unit test was added for this small CSS correction.

## Six customizable public wishlist designs, 10 December 2026

Implemented the approved Unwrapped, With love, The wish edit, Little keepsake, Wish journal and After hours directions. The editor's custom six-design gallery and the public link use the same presentation component, bundled artwork and existing six palettes. Colors, saved Gallery/List preference and independent price/goal visibility remain one authorized, revision-checked save. Both private-link and account-linked creators use this chooser. New choices do not require sign-in or a payment.

Public visitors can change their local Gallery/List view while retaining the gift/cash filter; it never writes the owner's settings. Product images remain fully contained and outside the hero. Two-column phone galleries keep cash receiving information on wider surfaces, and an open payment panel in List view expands for its QR. The public header uses a compact Create wishlist action. Long titles, empty lists, long notes, reduced motion, keyboard tabs and the existing Story/share controls remain supported. Homepage and shared-link OG designs are unchanged.

Migration `202612100002_public_wishlist_designs.sql` expands only the allowed cover identifiers and keeps all three legacy identifiers. Initial verification passed the complete source pipeline and production build, including 163 unit tests, plus the real local database suite covering all 72 design/palette/layout combinations, amount privacy, authorization, concurrent/stale writes and expiry. Fourteen focused desktop/mobile browser cases passed, followed by two cases covering production CSS precedence. Railway deployment `c02fa0bc-26cc-4b74-984a-822342a129e0` is live. All six designs/palettes, private amounts, stable expiration and QR/OG endpoints passed scoped hosted verification, and the temporary fixtures were removed. Browser, deployment and hosted CI evidence is recorded in VERIFICATION.md. This increment does not complete the separate public-launch gates or the deferred invitation/Premium scope.

## Free-account design exclusives, 10 December 2026

Three public designs (Unwrapped, With love, The wish edit) and three Story designs (Make a wish, The wish edit, Soft fold) remain account-free. All colors remain free. Little keepsake, Wish journal and After hours public designs, plus the other nine Story designs, are included with a free account. This is not a paid Premium tier. Public viewing stays account-free. Existing anonymous exclusive public designs are preserved; they can retain their current design and adjust colors/layout, but selecting a different exclusive design requires an account.

Appearance writes enforce membership in the server action and the PostgreSQL row-locked setter, including its legacy overload. Anonymous claiming uses the existing private capability and preserves gifts, public URL, QR, original expiry and revisions. A public link cannot claim a wishlist. Google PKCE intents bind an allowlisted internal design return path; password fallback uses the same return flow. The selected appearance or Story text/color is retained in the current tab for the return, without storing editing credentials. Cancellation keeps the original wishlist available.

Free Stories still render locally. Exclusive personal PNGs use a same-origin, authenticated, bounded and rate-limited POST endpoint with active-account and published-wishlist checks. It renders only bounded text, a palette, bundled artwork and the canonical public QR. It accepts no custom image/QR URL or private editing link. Responses are private/no-store. The native Canvas2D renderer shares the approved drawing primitives and layout source with the free renderer; exclusive layout implementations are absent from the browser entry point. Bundled Nunito and licensed Noto Emoji provide typography without relying on system fonts. Static sample thumbnails contain no user data. No personal exports are persisted and no external rendering provider is used.

Apply `202612100003_account_designs.sql` before this build. Verification and deployment results are recorded in VERIFICATION.md after completion. This change does not resolve the remaining public-launch gates or enable deferred invitations or paid Premium.

## Mobile homepage create bar, 10 December 2026

A fixed bottom Create wishlist action appears after the hero copy leaves view on phone-sized screens (660 px or below). It stays available while reading, hides again on return to the hero, and is hidden while a sample dialog is open. Desktop navigation is unchanged. It follows the existing hero motion state, with an IntersectionObserver fallback for reduced-motion mode, and respects bottom safe-area insets. Extra page padding keeps footer content reachable. No activity timer, scroll interception or new dependency is introduced. The homepage FAQ now explains that a free account unlocks all designs.

## Responsive editor, gift ordering and matching samples, 10 December 2026

The editor uses compact photo/price columns above 660 px and stacks them on phones. Details editing sits beside its heading, gift actions align right, the private-link/account actions fill their sections, and the final delete action sits alongside its explanation. List views have separators between gifts without a duplicate final divider. Confirmation dialogs fit their content at 560 px, edit dialogs use up to 760 px, and both stay inside smaller viewports. Destructive confirmations include Cancel with initial focus.

Custom rounded handles support animated mouse/touch sorting, keyboard pickup/move/drop/cancel, and tap-to-move alternatives. Reduced-motion settings disable sorting transitions and smooth keyboard scrolling. Optimistic ordering has explicit pending/error feedback and restores handle focus. The bound server action validates membership/capability, rate, revision and the exact gift ID set; the service-only database function locks the wishlist and increments its revision atomically. Existing ordering is backfilled, newly added gifts append, and public/editor projections share the saved order without extending expiration. Apply `202612100004_wishlist_gift_order.sql` first.

A shared 44 px hamburger button replaces mobile navigation labels, including app pages. It closes on link selection, outside interaction, Escape, focus leaving, or switching to desktop. The homepage sample now renders the same illustrated public presentation, item/cash filters, Gallery/List controls and closing note as live wishlists. The demo remains clearly labelled and uses only a non-payment sample QR. Deferred invitation samples and Premium scope remain intact.

Production-build browser tests cover 1440 × 900 desktop, 1280 × 800 laptop, 820 × 1180 and 768 × 1024 tablets, 390 × 844 phone and 320 × 740 narrow phone. The matrix checks overflow, controls, alignment, modal bounds, public separators, sample interactions and hamburger behavior. Separate desktop/mobile cases verify real saved order with mouse, emulated touch, keyboard and move buttons. This is browser viewport/emulation evidence, not physical-device certification. Full pipeline, hosted migration, deployment and live results are recorded in VERIFICATION.md.

Railway web deployment `13585e02-9c62-4976-9e69-b2c7c69d7a27` is live. Hosted CI run `48547115239` passed both feature modes, and scoped live browser/database verification passed. Test wishlists and their images were removed. See VERIFICATION.md for the exact scope and evidence.

## Cash-gift receiving layout, 10 December 2026

Cash gifts now occupy the full collection width in Gallery and List views. Their compact illustrated heading stays in place when a receiving method opens. QR images sit beside the recipient, account details and actions where space allows, then stack on smaller surfaces. Download and copy actions share dimensions, alignment, colors and wrapping in both the homepage sample and public wishlists. Product gallery columns follow the number of product gifts, without reserving an empty column for a cash gift. A lone product beside cash gifts retains the compact image-and-description layout on larger screens. Removed the redundant homepage-only receiving styles.

The shared renderer preserves QR image data, download names, clipboard feedback, owner-preview behavior and publication/privacy boundaries. No schema, quota, authentication or payment-processing change is included.

Local verification: the complete check pipeline passed with 184 unit tests, three backup tests, four maintenance tests, architecture/custom-control/unused/duplication checks and a production build. Formatting, secret scanning and diff checks passed. Six applicable production-browser tests passed across desktop and mobile Chrome: the creation/publication/media workflow, editor/sample responsive matrices, sample QR download and clipboard behavior. The matrices cover 1440, 1280, 820, 768, 390 and 320 px widths. New regression assertions reproduce the mixed-gallery screenshot, compare button dimensions/styles and verify full-width QR-only/account-only public sections in Gallery and List views. Hosted deployment and CI evidence follow in VERIFICATION.md.

Final Railway deployment `3f0702b0-8af4-4538-b621-061102cf4a78` is live for `49857a1`. Hosted CI `48554362670` passed both feature modes. Live browser checks repeated all six widths and verified mobile copy feedback; see VERIFICATION.md.

## One account-free design per surface, 10 December 2026

The wish edit is now the only public wishlist design available without an account. Soft fold is the only account-free Story design and is the initial selection, shown first in the signed-out Story gallery. The other five public designs and eleven Story designs require a free account. All six colors and Story labels remain customizable without payment or sign-in. Public guests can still view every saved design.

Apply `202612100005_single_account_free_design.sql` before this application version. New lists default to the minimal public design. Existing saved appearances are not rewritten, but all future appearance saves enforce the new single-design policy in the chooser, server action and row-locked database setter, including its legacy overload. Keeping an old exclusive choice no longer bypasses the save check. The original private capability, account claim, revisions, publication clock and expiry behavior are retained.

Make a wish and The wish edit Story drawing implementations moved out of the browser renderer into the server-only export graph. Generic sample thumbnails for those two designs were generated in all six palettes, using bundled artwork and fonts. Protected personalized exports retain account verification, rate limits and private/no-store responses. No personal export storage, payment gate or new dependency was added.

The complete local check pipeline passed with 184 unit tests, three backup tests, four maintenance tests and a production build. Local PostgreSQL checks passed, covering one anonymous design, both appearance setters, rejected legacy re-saves, all colors, all 72 account appearance combinations, unchanged expiry and concurrency/privacy boundaries. Formatting, secret scanning and diff checks passed. Production-browser and hosted evidence are recorded in VERIFICATION.md after completion.

Six applicable production-browser cases passed across desktop and mobile Chrome; two duplicate mobile matrix cases were skipped. They cover all locked choices, sign-in/claim/return, all twelve Story exports across six palettes, appearance persistence, stale saves and six responsive widths. No local verification failures remain.

Railway deployment `c901a5d9-c2b0-4dba-89a8-481a606e257e` is live with application commit `882d274`. Hosted database checks confirmed the single anonymous choice in both appearance setters, and live browser checks confirmed the free Story download, all public design gates and six viewport widths. The temporary hosted wishlist was removed. The gift-order fixture was updated to use the new anonymous design and passed on desktop/mobile. CI now uses Ubuntu 24.04 after a rolling runner image failed to install browser font packages. Final CI evidence is recorded in VERIFICATION.md.

Hosted CI run `48570075732` passed both launch and events-enabled modes on `6c58439`. Application files match the verified live deployment. No known check failure remains for this increment; this does not certify the outstanding broader launch gates.

## Profile navigation and Google branding preparation, 10 December 2026

Signed-in visitors now see their first name and Google profile photo at the top right of the homepage and app pages. A shared custom dropdown contains My wishlists, Account settings and Sign out, plus My events only in event mode. Adjacent duplicate account links are removed. The mobile hamburger includes Create wishlist. Escape restores focus; outside interaction, focus departure and navigation dismiss the menu. Sign-out uses the existing authentication action.

The server verifies the user and sends only the bounded first name and validated photo URL to presentation. Four explicit Google avatar hosts are allowed through the image optimizer; gift photos, payment QRs and CSP remain unchanged. Missing or failed photos use an initial. Display metadata is never used for authorization. The profile and hamburger menus share dismissal behavior.

Occasion copy now leads with birthdays: “For birthdays, Christmas or just because.” Supporting text explains sharing by link or QR code anytime, and the primary sample opens birthday wishes. The privacy policy now describes Google profile data, purpose, storage, providers, retention and user controls. The user approved the public operator name and contact. A configurable homepage verification tag supports Google Search Console ownership verification.

The full local check pipeline passed with 193 unit tests and a production build. Seventeen applicable production-browser tests passed; three duplicate mobile matrix cases were skipped. Checks cover profile dismissal/sign-out at six widths, Google PKCE cancellation, account claiming, responsive editor/sample layouts and landing animations. Google branding already has the Wishfully name but verification is blocked by ownership/privacy findings; additional homepage login/purpose findings were not reproduced by unauthenticated HTTP checks. Final deployment and provider results follow in VERIFICATION.md.

## Account-only custom wishlist links, 10 December 2026

Signed-in owners can choose an optional `/<name>` link in the wishlist editor. The name accepts 3 to 30 ASCII letters, digits and single hyphens, beginning with a letter; input is normalized to lowercase. Existing and planned application route names are reserved. Each wishlist gets one fixed custom link, with that limitation explained before saving. The original long URL and QR codes keep working; copied/shared links prefer the custom name. Public pages reuse the same presentation and title/color social image, with the custom canonical URL and noindex metadata.

The database enforces active account ownership, revision checks and one globally unique name per wishlist. Concurrent claims have one winner. A custom link cannot publish a draft or bypass hidden prices, moderation, account deletion or expiry. Names survive deletion as unassigned records to prevent old links from being taken over. Claim attempts are limited by both IP and verified account. The public read exposes no account ID or editing credential. Account exports include claimed links, and privacy copy explains predictable URLs and retained names. Anonymous owners retain their existing links and see the custom-link benefit in the free-account prompt.

The additive migration is `202612100006_custom_wishlist_links.sql`; it must precede the application deployment. Local PostgreSQL authorization/concurrency/lifecycle checks passed. Final source, browser and hosted evidence is recorded in VERIFICATION.md. Google branding remains a separate provider verification and is not represented as completed by this feature.

The custom-link migration is applied in production and the final web deployment is live at `https://wishfully.me`. All 197 unit tests and the PostgreSQL boundary/concurrency suite passed locally. Custom-link browser cases passed in both launch and events-enabled production builds; the live editor/profile were also checked at six widths from 320 to 1440 pixels. The user's existing production wishlists were not modified. See VERIFICATION.md for the final hosted workflow result. Google branding remains pending the provider's ownership propagation and recheck.

## Personalized guest Story previews, 11 December 2026

Guests can preview all eleven account-only Story designs with their own wishlist title, optional label, headline, note and chosen colors. The existing server painter produces a fixed 432 × 768 proof with a baked-in preview mark and a placeholder QR. Only verified accounts can request full-size exports containing the public wishlist QR. Preview requests retain exact-origin checks, bounded streamed JSON and text validation, publication/expiry/moderation checks, shared render concurrency limits and private/no-store responses. A separate per-IP limit bounds guest preview work. No personal image is stored, and protected drawing code remains server-side. Screenshots of a preview remain possible; the embedded mark and placeholder QR survive screenshots. The basic guest design still downloads with the real public wishlist QR.

Changing a design or text cancels the previous request and preserves the latest selection. Preview failures show retry feedback. Signing in keeps the selected design, colors and text through the existing return flow. Both design choosers now label exclusive choices “Free with an account.” Guest limits stay at 10 items; linked accounts retain 20. One guest design per surface, public publishing/sharing and all existing features remain available.

The full local check pipeline passed with 206 unit tests and a production build. Four production-browser cases passed across desktop and mobile Chrome, covering all eleven personalized guest previews, all twelve downloadable layouts across six palettes, correct public QR modules, sign-in restoration and retry handling. The responsive matrix covered 320, 390, 768, 820, 1280 and 1440 px. Formatting, secret scanning and diff checks passed. The deployment is live and hosted CI passed both configurations. Live anonymous preview and access-boundary checks passed, along with six responsive widths. Detailed evidence is recorded in VERIFICATION.md.

## Square gift photos, Google-only access and editor recovery, 11 December 2026

Manual gift-photo uploads open a local square crop dialog with pointer/touch positioning, keyboard arrows, bounded zoom, reset and cancellation. Only the accepted crop enters the form. The field shows the resulting square image and supports adjusting the crop from the original file before saving. Cancel retains an earlier accepted selection; form reset/unmount release object URLs and cancel preparation. Client size/type/pixel limits and server validation remain active. Payment QRs keep the separate full-image, lossless path. Imported store images are unchanged.

Restored the top and bottom spacing around Wishlist details and removed the trailing private-editing-link divider. Both selectors now override the shared editor reset without altering other sections.

Google is the only application account sign-in and signup method in both launch and preserved event modes. Removed password forms, actions, schema, recovery and the obsolete callback. Existing verified sessions can resume a pending claim/design through an authenticated, rate-limited action. Local tests provision disposable sessions directly through the loopback SDK; production has no test-auth route. The hosted Email provider was disabled and its runtime reports email=false, google=true and signupDisabled=false. Guest capabilities and account data remain intact.

The production server recorded a missing Server Action from an older deployment. Shared forms now catch that specific condition and offer a full reload without automatically retrying a mutation. The error boundary provides the same recovery, and Docker builds receive a unique deployment ID for Next.js version-skew handling. Normal deletion, including the last gift, and an intercepted stale-action response pass browser checks without a page crash.

The local check pipeline passed 210 unit tests plus type, lint, architecture, custom controls, unused/duplicate code, backup, maintenance and production build checks. Formatting, secret scanning and diff checks passed. Crop/sidebar checks cover 320, 390, 768, 820, 1280 and 1440 px; desktop/mobile creator flows preserve the QR pixels. Account claiming, cancellation, 10-to-20 limits, cross-browser ownership and stale editor denial passed separately. Railway deployment fe7a895e-1c6a-4833-9b22-9d1be415c9ee is live for application commit 4cff0de. Hosted CI run 48625389676 passed both feature configurations, including all applicable browser cases. Live checks confirm Google-only login, retired password/recovery routes returning 404 and an active deployment ID. Deleting every gift from an already published list also passed on desktop and mobile. Final evidence is recorded in VERIFICATION.md. Hidden invitation/Premium scope is preserved; physical-device and Google branding verification are separate outstanding work.

## Centered wishlist sign-in, 11 December 2026

The wishlist sign-in heading, illustration label, supporting copy and privacy note are centered inside the existing bounded column. The Google and account-free actions both span the column. Other page headings and the hidden event login layout are unchanged. Removed the obsolete direct-details spacing rule for the retired password form. The production build, formatting and all four desktop/mobile Google authentication checks passed. A six-width browser inspection from 320 to 1440 px verified centered content, matching action widths, minimum touch targets and no horizontal overflow or browser errors. Railway deployment 3d4bd1cc-d77f-4f74-82cd-144397bd3f96 is live, and the same six-width checks passed on wishfully.me. Detailed evidence and the separately running hosted CI workflow are recorded in VERIFICATION.md.

## Public visitor actions and private-link hardening, 11 December 2026

Public wishlists now end with one softly highlighted, full-width “Create your own wishlist” link, using the selected theme. Gift information opens from a padded info-icon row instead of a dropdown. A centered, labelled report icon replaces the left-aligned text link. Link copying, wishlist QR downloads and Story creation stay in the creator editor. Gift payment QR downloads remain available to recipients. Signing in to unlock a design returns the verified creator to their editor, not the public page.

New private editing links carry the bearer secret in a URL fragment, exchange it in a server action, clear the fragment from browser history, and open a non-secret wishlist ID backed by an HttpOnly cookie. Separate bounded cookies support multiple guest lists. Existing legacy private links remain compatible; these older URLs can still enter provider access logs. Do not treat historical logs or previously shared private links as sanitized by this change.

Image encoding, product metadata fetching and social-image rendering now reject excess concurrent work instead of allowing unbounded process work. These process limits complement the existing database-backed rate limits; they do not impose a global spending ceiling or stop a distributed botnet.

Local source checks and the production build passed, as did database authorization/concurrency checks and private R2 integration. New desktop/mobile tests verify revoked/deleted session replay denial, fragment-to-cookie access and denial from an unrelated browser. The public create action fits 320, 390, 768, 1024 and 1440 px. The desktop/mobile Story flows passed. A stale public-Story expectation in the palette test was updated to the new creator-only UI, and both palette tests then passed. Public action checks passed on desktop/mobile, including modal dismissal/focus, full-width sizing and a centered report control. Production HTTP boundaries, dependency audit and secret scanning passed. The first live deployment passed the five-width check and the temporary wishlist was removed; final CI/deployment evidence is recorded separately.

## Wishlist navigation and footer refinement, 11 December 2026

The My wishlists create action fills the mobile header width. Each wishlist has a top-right kebab disclosure with Edit, View (published lists only), and Delete. Deletion retains the explicit confirmation and restores focus to the kebab when cancelled. Header account controls show a circular photo or initial only; the first name remains in the accessible label.

Public wishlists place gift information on the left and the report flag on the right. The compact Create your own wishlist action appears only when the footer is fully in view and hides when it leaves, with reduced-motion support and reserved footer space. Footer branding and links align at the top on desktop and stack on smaller screens. Cash copy explicitly describes the current direct-to-recipient flow without presenting a future payment integration as live.

Focused desktop/mobile checks passed for the account control, row menus, confirmation focus and public footer actions. They cover phone, tablet, laptop and desktop widths. Final production build and hosted CI evidence are recorded with deployment verification.

## Public create bar reference styling, 11 December 2026

The public wishlist create action now matches the homepage reference: burgundy, white text, the shared rounded control radius, and a full-width button inside a white bottom bar on phones. Desktop keeps the compact placement with the same burgundy treatment. Footer-only visibility, safe-area spacing and reduced-motion behavior are preserved. The production build and both focused browser checks passed across 320–1440 px, including button color/radius, mobile width, visibility and footer overlap checks. The mobile result was visually inspected against the supplied reference.

## Customization and unified profile navigation, 11 December 2026

Custom links and the design launcher now share one “Make it feel like you.” section. Guests retain the design launcher without a custom-link form. Appearance saving follows the controls and preview in document order and spans the bottom of the desktop workspace; on phones it follows the stacked preview. Existing authorization, preview restrictions and revision validation are preserved.

Signed-in navigation uses only the circular profile menu, including the current page navigation, Create wishlist, My wishlists, account settings and sign out. Logged-out visitors retain the hamburger. The profile dropdown scrolls within short viewports. Focused appearance checks passed on desktop/mobile, with bottom placement and overflow assertions from 320 to 1440 px. Profile checks cover both homepage and app navigation, sign out and six responsive widths. Production build and source checks passed; final hosted checks and deployment are verified separately.

## Display names, return navigation and custom-link confirmation, 11 December 2026

Wishlists have an optional, editable public display name of up to 40 characters, separate from the title and unique URL. New signed-in forms suggest the Google first name; creators can change or remove it before saving. Existing lists remain unnamed. All six public designs and the appearance preview display the name when present. Long, unbroken names wrap on small screens, including the return link.

The public create bar appears after the wishlist header scrolls above the viewport, hides when returning to it, and stays hidden while a modal is open. For short lists whose header cannot fully scroll away, reaching the bottom also reveals the action. It opens creation directly. A private source reference retains “Back to [name]’s wishlist” during creation, editing and account claiming, with the source title as fallback. Sources must currently be public; expired, blocked or deleted sources do not render a return link. No source reference is included in the public projection.

Custom-link saving now requires a custom confirmation dialog showing the exact normalized URL and the one-time restriction. Go back preserves the input. The server continues to enforce account ownership, availability, uniqueness and one-time assignment.

Apply `202612110001_wishlist_display_names.sql` before deploying. Default RPC arguments preserve older callers during rollout, and older edits preserve existing display names. Local source checks, 230 unit tests, the production build and PostgreSQL authorization/concurrency tests passed. Six focused desktop/mobile browser cases passed across runs, covering source navigation, display-name edits, account claiming, optional-name prefill, source deletion, custom-link confirmation/cancellation, and CTA visibility across 320–1440 px. Full hosted CI and live verification are recorded separately. Hidden invitation and Premium features are unchanged.

## Live display-name and return-flow verification, 12 December 2026

Tested production in Chrome at 1440×900 and 390×844 with disposable wishlists and real Google account selection. Guest display-name edits persisted through account claiming and appeared on published public pages. The source-wishlist return link survived Google sign-in and opened the original list. The create bar appeared after scrolling and hid at the header. Custom-link cancellation retained input; confirmation saved the one-time link on both sizes.

A pre-hydration custom-link submission could perform a native GET and discard input. The input and submit button now remain disabled until hydration. A server-render regression test covers that guard; the existing browser tests cover the enabled confirmation flow. Validation: 231 unit tests, full `npm run check` including production build, and six focused production-build browser tests passed using Chrome. Physical phones and Google branding verification remain separate checks; the live Google chooser still displays the Supabase host.

## Compact public gift cards, 12 December 2026

Single-gift gallery cards now use a bounded 180-pixel photo column (100 pixels on narrow containers) and a maximum 680-pixel card width instead of expanding into a page-wide hero. List photos are capped at 160 pixels. Cash receiving panels keep their full-width layout. Production build, custom-control checks and both desktop/mobile public-action browser scenarios passed, including overflow checks at 320, 390, 768, 1024, 1280 and 1440 pixels. Browser tests used the disposable local backend and installed Chrome. Physical devices were not tested.

Follow-up: centered single-gallery and list cards now stop at 560 pixels wide rather than filling a desktop row, with list thumbnails capped at 120 pixels. This removes the oversized empty right side while retaining full available width on phones. Both responsive public-action scenarios passed against the production build over local HTTPS.

Gallery follow-up: cards stretch to the height of the tallest card in each row, keeping their lower edges aligned when optional prices or text differ. Images retain their existing aspect ratio and full containment. Production build passed.

Consistent gallery follow-up: all gift counts now share centered columns capped at 280 pixels, removing the special single-item row and oversized sparse galleries. Tightened body spacing while retaining equal row heights and contained images. Removed obsolete column-gap tokens. Production build and both production-HTTPS responsive public-action scenarios passed.

Alignment follow-up: compact gallery columns and list cards align to the left edge of the collection instead of centering. Width caps and equal gallery row heights remain unchanged.

## Four-card responsive gallery, 12 December 2026

Gallery cards use two columns on laptop/tablet/phone and four on wide desktops (viewport at least 1440 pixels and collection width at least 1000 pixels). Collection-level container sizing keeps narrow previews and the journal sidebar readable. All columns remain left aligned and capped at 280 pixels. Product-only galleries use equal row tracks; cash receiving details retain natural expansion without stretching unrelated gifts. Removed obsolete design-specific column tokens.

A disposable four-product fixture with differing titles, price and description passed production-HTTPS browser checks at 1920, 1440, 1280, 768, 390 and 320 pixels in desktop and mobile Chrome projects. Assertions cover column/row counts, left alignment, equal card heights, width caps and horizontal overflow. Both existing public-action scenarios passed too. Production build, focused lint, formatting and custom-control checks passed. Screenshots were visually inspected for desktop, laptop, tablet and phone. Physical devices were not tested.

List-view clarification: removed the earlier 560-pixel card cap. List rows now fill their collection while keeping small contained thumbnails. The four-card regression now switches between Gallery and List at all six widths and asserts every list row matches its collection width. Both desktop/mobile production-HTTPS runs passed after this change.

## Full-width grid across every template, 12 December 2026

This supersedes the compact fixed-width/left-alignment experiments above. All six templates now distribute gallery cards evenly across the collection using flexible equal-width tracks. Four columns fit wide desktop collections; two columns fit smaller screens and narrower template content such as Journal. Product galleries maintain equal card heights. Gallery image frames are capped at 240 pixels tall to avoid oversized sparse layouts, while uploaded photos remain contained. List rows fill the collection width.

All 12 production-HTTPS browser tests passed (six templates in desktop and mobile Chrome, each checked at 1920, 1440, 1280, 768, 390 and 320 pixels). They assert both grid edges reach the collection edges, equal widths/heights, expected column/row counts, full-width list rows and no horizontal overflow. Production build, focused lint, formatting and custom-control checks passed. Desktop screenshots of all six templates and representative laptop/tablet/phone screenshots were visually reviewed. Physical devices were not tested.

Gift-card empty states: product cards now show muted “No estimated price added.” when an optional price is absent and visible, and “No extra details added.” when no description, notes or variant was supplied. Hidden prices remain hidden; cash gifts retain their existing presentation. All six templates share this rendering in gallery and list views. Production build, focused lint, controls, three amount-rendering tests and all 12 responsive browser tests passed. Desktop and phone screenshots were reviewed.

Public report label: the report link now displays its flag and “Report wishlist” label above 660 pixels, matching the adjacent information action. On mobile only the flag is visible; the link retains “Report this wishlist” as its accessible name at every width. Both desktop/mobile public-action tests passed across 320–1440 pixels, including label visibility, right alignment and overflow checks. Desktop and phone screenshots were reviewed. Production build, focused lint, formatting and custom-control checks passed.

Public create-action follow-up: mobile now reveals the fixed create bar as soon as scrollY is positive, rather than waiting for the wishlist header to leave the viewport. It hides at the top and while a dialog is open. Above 660 pixels, the same source-preserving creation link lives permanently in the app footer with no scroll visibility or fixed positioning. The desktop footer no longer reserves space for a floating bar. Both responsive browser scenarios passed at 320, 390, 768, 1024, 1280 and 1440 pixels, checking early-scroll visibility while the header is still visible, static desktop placement, source links and modal behavior. Production build, focused lint and custom-control checks passed; desktop screenshot reviewed.

Footer refinement: above 800 pixels, the brand spans the two footer rows while the create action sits directly beneath the links, removing the empty lower-left row. Tablet layout remains stacked. Mobile reveal now waits until the last visible gift enters the viewport (100 pixels clear of the bottom) and the page has scrolled, superseding the first-scroll behavior. The bar uses a 300 ms fade and eased slide, with reduced-motion preferences respected. Both production-HTTPS responsive browser scenarios passed at six widths, asserting initial-scroll hiding, last-gift reveal, desktop compact alignment, source links and modal hiding. Production build and focused lint passed.

Live footer/reveal verification: checked wishfully.me/asther in Chrome at 390×640 and 1440×900. The mobile bar remained hidden before the last gift crossed its reveal threshold; sampled intermediate opacity and translation values confirmed the fade/slide animation. Desktop footer action was static, 12 pixels below its links and alongside the brand block, with no extra grid row. Browser viewport override was reset afterward.

Optional sign-in navigation: logged-out desktop visitors now have Sign in beside Create wishlist in the homepage and app navigation. Mobile menus include the same optional sign-in route; the homepage hides the extra inline link on phones to prevent crowding. Signed-in users retain the profile menu. Guest creation still routes directly to /wishlists/new. Production build, focused lint, custom-control checks and account navigation browser checks passed (three passed, one intentional duplicate responsive-test skip).

Guest navigation correction: removed My wishlists from logged-out app and homepage navigation, including hamburger menus. The app header now offers Create wishlist and Sign in to guests; homepage informational links remain. My wishlists stays in the signed-in profile menu. Browser checks cover homepage, login and creation at desktop and phone widths, plus signed-in profile navigation and sign-out (three passed; one intentional duplicate responsive skip). Production build, focused lint, formatting and controls passed.

## Consistent gift cards and cash categories, 12 December 2026

All public/sample gift types now share equal gallery slots, square photo areas and the existing details dialog on desktop and phone. Cash gifts no longer span the gallery row. Uploaded product photos fill their square frame with `object-fit: cover`; receiving QR codes retain their uncropped image behavior inside details. List view remains full width. The grid count includes cash gifts.

Cash gift forms now offer 28 purpose/occasion categories with matching original interface glyphs, including birthday, Christmas, wedding, travel and donation. A compact category badge accompanies the existing envelope illustration. Payment summaries show QR, bank or wallet glyphs (QR presence takes priority; bank is inferred from the creator's provider label). This does not add payment processing or payment links. Existing gifts default to General cash gift. The additive `202612120001_gift_categories.sql` migration preserves service-only privileges, row locking, quotas and atomic revisions and adds a database allowlist.

Verification: production build, lint, custom-control checks and 236 unit tests passed. The local PostgreSQL authorization/concurrency suite passed with the new migration. Six mixed-card template tests and six product-gallery tests exercise 1920/1440/1280/820/768/390/320 widths as applicable; four mobile/responsive cases passed. Category editing through the real owner form passed on desktop and emulated mobile. No physical-device certification is implied. Deployment/live evidence is recorded separately after completion.

## Wider gift details, 12 December 2026

Gift details now explicitly override the shared picker width: up to 1040px on desktop with safe viewport margins. At 760px and above, the square photo sits beside the description; receiving methods use the full width below. Phones retain the stacked layout. The shared picker previously overrode the lower-specificity gift width, producing a 400px modal. Responsive assertions now check rendered width and image/detail placement for every public template.

## Gallery-only wishlists, 12 December 2026

Removed List view and its active application implementation: visitor toggle/state, appearance radio choices, layout types/validation fields/props, list-specific styling and unused grid/list glyphs. Gift filtering remains. The application saves appearance without a layout argument. Migration `202612120002_gallery_only.sql` converts existing preferences to Gallery and constrains persisted layout to Gallery. Historical migrations and service-only legacy RPC signatures remain for safe rollout and replay, but old List requests normalize to Gallery; no List renderer remains. Story designs and unrelated event features are unchanged.

### Stable filtered grid — 12 December 2026

Gallery column counts now depend only on viewport/container size, not visible gift count. Filtering to a single cash gift keeps it in the first column at the same width as All wishes; three product gifts also preserve their slots. Removed the unused gift-count CSS variable. All six covers passed filtered-width/first-column checks at 1920, 1280, 820, 390 and 320px, along with equal-height/square-photo and dialog checks. Production build and 13 relevant browser cases passed.

## Payment QR sign-in gate and themed gift dialogs — 12 December 2026

Bank/wallet receiving QR uploads now require an active server-verified account. The check runs before decoding/writing combined cash-gift and receiving-method submissions, on standalone QR uploads, and at the shared image storage boundary. Gift photos, cash gifts without QR uploads and existing public QR viewing remain available without sign-in. The editor hides QR upload inputs for guests and offers sign-in that preserves the authorized draft through the existing claim flow. Private editing credentials alone cannot authorize a new QR upload.

Gift dialogs carry the selected card's palette, surface, radius and shadow through the portal. Product dialogs are capped at 680px and cash dialogs at 880px, with a 240px desktop image column and no repeated gift heading. Phones retain stacked details. Payment QR downloads use a filled selected-accent primary button with white text. Verification and deployment evidence are recorded separately.

## Illustrated collection integration, December 13, 2026

Velvet, Daydream, Conservatory and Christmas now have production public views, themed gift dialogs and server-rendered Story exports. Public pages use compact headers independent of Story layouts; Story QR compositions remain distinct. Appearance previews use sample gifts for empty lists. Menu hover is subtle.

Three distinct new signed-in accounts publishing their first nonempty wishlist through an owner's public wishlist link unlock all three referral designs together. The database deduplicates credits, rejects self-referrals and permanently records earned rewards. Drafts and historical signups do not earn retroactive credit. Both save actions and export routes check server entitlements; anonymous previews do not grant saving/export rights.

Christmas is available to signed-in accounts through January 6, 2027 (Philippine time). Expired public pages fall back to Minimal. Effects respect reduced motion and can be paused; audio starts only after an explicit click, pauses when hidden, and is exclusive to Christmas. Music attribution and bundled font licenses are included.

Verification: local SQL transaction tests cover entitlement enforcement, referral qualification/deduplication/self-referrals and durable rewards. Unit tests cover access checks and seasonal boundaries. Responsive checks cover all four public designs at 320, 390, 820, 1280 and 1440 pixels, including gift dialogs.

### Public collection art direction refinement

The four public views now have distinct page treatments: gilded burgundy invitation and striped paper (Velvet), constellation on a blue graph-paper canvas (Daydream), arched botanical stationery and trellis (Conservatory), and evergreen/gold panels with red ribbon stripes (Christmas). Collection panels, decorative dividers and header framing extend the illustration style beyond a single hero image. Mobile headers give the title its full width with a separate illustration beside the owner label. Story compositions and QR positions are unchanged.

Validation for this visual refinement: lint, TypeScript, custom-control checks, architecture boundaries, duplicate checks and production build passed. Twenty responsive browser cases (four themes at 320/390/820/1280/1440 pixels) passed without horizontal overflow; gift dialogs opened and closed successfully.

### Distinct public layouts, approved December 13, 2026

Replaced the shared split-hero composition with four separate structures: centered invitation/catalogue (Velvet), introduction sidebar beside a two-column pinboard (Daydream), large editorial botanical masthead with arched gallery photos (Conservatory), and left-illustration festive shop window/awning (Christmas). Card typography and surfaces now vary with the page. The shared public sample uses four identical gifts and Ash's mock name to compare compositions fairly. Story geometry and referral/seasonal permissions are unchanged.

The user approved all four compositions for production. Comparison page: `outputs/premium-designs/public-layouts.html`, served at port 4175; interactive public samples at port 3100. Lint, typecheck, controls, duplicate checks, boundaries and production build passed. Responsive checks cover four designs at five widths, two-column phones, filtering without expanding the remaining card and gift-dialog opening/closing.

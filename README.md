# Wishfully: wishlist launch

A Philippines-focused wishlist app for sharing gift ideas and cash gifts by link or QR code. The default launch needs no account and has no reservations or payment processing. Cash gifts support creator-named wallets, banks and other receiving methods, with optional account details and uploaded payment QR codes.

Invitation, RSVP, reservation and Premium implementations remain in the repository behind `NEXT_PUBLIC_ENABLE_EVENTS=false` (the default). The homepage, navigation, previews and metadata focus on wishlists. Deferred routes return 404 and their server actions reject calls even when posted to another URL. Re-enable events only by setting the flag to `true` **before building** and redeploying. Paid checkout remains separately off.

Read [implementation status](docs/IMPLEMENTATION_STATUS.md) and [verification evidence](docs/VERIFICATION.md). The app is available at <https://wishfully.me> on Railway trial hosting, with Google sign-in verified in Chrome on the custom domain. The former Railway address redirects safe navigation to the new origin. This is not an approved public launch. The approved operator/privacy contact is published. Google branding verification, remaining hosted authentication cases, physical-device testing and independent security review remain release gates. Hosting and maintenance instructions are in [operations](docs/OPERATIONS.md).

## Media storage

Supabase remains the database and Google authentication provider. Uploaded gift photos and payment QR images can use a private Cloudflare R2 bucket through the media Worker in `deploy/media`. Set `MEDIA_STORAGE_PROVIDER=r2` and the three server-only R2 variables documented in `.env.example`. Local development defaults to Supabase Storage. Do not change providers on a populated deployment without copying and verifying every current media object first. See [R2 operations](docs/OPERATIONS.md#cloudflare-r2-media-storage).

Public wishlist images are delivered by Cloudflare after checking current publication, moderation and expiry in Wishfully. Private previews and lossless PNG QR downloads retain their existing app-side authorization. Backups, restoration and scheduled cleanup use the selected provider. `npm run test:media` verifies the actual local Worker/R2 binding without cloud credentials.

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

Start a wishlist at `/wishlists/new`. Creators can optionally use Google at `/login`, then find saved lists at `/wishlists/mine`. Follow [Google sign-in setup](docs/GOOGLE_SIGN_IN.md) to configure the provider and enable `ENABLE_GOOGLE_AUTH`. Google is the only account sign-in and signup method. Email/password, email codes and password recovery are removed from the app; disable the Email provider in production Supabase Auth. `/new` remains disabled in the launch configuration. Never reuse the local authentication configuration in production unchanged.

The already-created local `.env.local` is ignored and is **not** part of the source archive. No live payment or email credentials were added.

## Preserved invitation and Premium surfaces (hidden for launch)

- Browser-local drafts and artwork, host authentication/recovery, event editing, invitation templates/presets, cover cropping, publication and expiration.
- Separate invitation-only and invitation + wishlist links for the same event, a separate event-linked wishlist URL, copy/share, PNG QR codes, map links and calendar downloads.
- Household access/revocation, capacity/deadlines, account-free RSVP edits, offline replies, counts, guest contact instructions and copyable reminder text.
- PHP price bounds, gift details/images/notes/variants/quantities, retailer links, availability, anonymous atomic reservations, purchase reporting, cancellation, secure ownership cookies and private links.
- Optional encrypted email recovery for gift and RSVP links; link rotation; owner/co-host privacy; exports; deletion/restore controls.
- Premium custom questions, branding controls, gallery, co-hosts, scheduled/cancelable reminders, tables/chairs, assignments, published personal seats, printable lists and draggable/keyboard-accessible table layouts.
- Maya-hosted checkout adapter, verified settlement/reconciliation, event passes, receipts/history and reversal review. Merchant credentials and live tests are still required.
- Approved affiliate-template adapter with exact-domain checks, disclosure and original-link fallback. No retailer approval or commission reporting is simulated.
- Maintenance/outbox jobs, expiry notices, media/record cleanup, aggregate metrics, abuse reports, administrator allowlist, operational health, verified backup manifests, media restoration and deletion-ledger replay tools.

## Free wishlists and optional accounts

Creation starts with a name and an expandable optional message. **Continue to gifts** opens the gift composer directly. A gift needs only its name; photo upload and optional price stay visible, with size, colour and longer notes available on request. The Add gift action stays within reach while scrolling the form. Successful saves bring the saved gift into view, with **Add another gift** and **Review and publish** available next. Publication reveals the public link and primary copy action, with the existing Story designer available separately. No account is required, and the original artwork and twelve Story designs remain.

Saved gifts have a left-side drag handle and right-side edit/remove actions. Drag with a mouse or touch, use Space/Enter and arrow keys, or tap the handle for Move up/Move down. The saved order is shared by editor and public views; stale or unauthorized changes are rejected. Apply `202612100004_wishlist_gift_order.sql` before deploying this version. Small-screen navigation uses the same rounded hamburger on the homepage and app pages. The sample wishlist uses the actual public presentation, filters and layout controls with clearly labelled example payment details.

Unfinished gift text, store links and prices are retained in session storage in the current tab. Payment details, uploaded files and private editing credentials are excluded. Saved submissions clear the draft even at the item limit. Completion feedback remains available after submission controls disappear. Optional sections reveal restored content and invalid fields automatically.

A new cash gift can include its first bank/wallet details and receiving QR in the same submission. Adding a bank/wallet receiving QR requires an active signed-in account; gift photos and cash gifts without QR uploads remain available to guests. Details are optional, but starting them requires a provider, recipient and explicit visibility confirmation. The gift and receiving method commit in one database transaction using the existing authorization, revision and quota checks. QR decoding happens before writes; storage uses the existing lossless media lifecycle. An upload failure leaves a saved gift with a clear recovery message, and incomplete receiving methods stay unavailable to visitors. Apply `202612100001_cash_gift_setup.sql` before deploying this flow. Adding another receiving method can also include its QR in one save.

New wishlists start as private drafts. Add multiple gifts and upload photos directly in the gift form, then choose **Publish wishlist** when ready. Publishing requires at least one gift. Draft pages, photos, payment QRs, share QRs and social previews are unavailable publicly; authorized owners can preview their media. Existing shared wishlists remain published. Saved changes after publication appear immediately. Publishing never extends the original 30-day expiration. Apply migrations through `202612090001_wishlist_publication.sql` before deploying this build.

The **My wishlists** dashboard groups drafts and published lists, with custom Edit, View and Delete icon actions. Editing and deletion use explicit dialogs rather than nested dropdowns. Delete requires typed confirmation and returns to the dashboard or creation page after completion.

Wishlist names, messages, gift details, payment details, reports and Story labels show live character counts. Overlong pasted text stays editable, with inline feedback and saving blocked until corrected. Required text cannot be whitespace-only. Limits are shared with server validation, trim outer whitespace and count Unicode code points consistently with Zod and PostgreSQL. Draft restoration, form resets and automatic product details refresh the counters. Story exports are blocked while labels exceed their limits instead of silently cutting text.

Store links can be pasted with or without `https://`. Saving adds HTTPS to a bare domain such as `shopee.ph/product/...` or `www.lazada.com.ph/products/...`, preserving its path, query and fragment. The form and server share normalization; existing HTTPS validation and private-credential restrictions still apply.

Pasting a Shopee PH, Lazada PH or TikTok Shop link also attempts to fill the name, photo and price from public product metadata. Automatic details can be turned off, and fields remain editable during requests. Only unambiguous PHP prices are filled; unsupported currencies, variant ranges and missing prices stay manual. Requests never overwrite typed edits. Imported photos are revalidated, compressed and saved through the existing wishlist image lifecycle only when the gift is saved. This uses no paid data API or retailer credentials, but hosting requests/compute and saved-photo storage still consume resources. Public previews use a bounded process-local cache for up to 10 minutes; retries are rate limited per IP and wishlist.

Autofill is best effort, not an official retailer integration. A local live Lazada test imported and saved a LEGO product's name, photo and ₱1,850 price after adding support for its embedded product JSON. This price source requires matching product/SKU identifiers and explicit PHP currency; multi-variant products need a matching variant in the URL. Unclear prices stay manual. The Shopee sample had no readable product metadata and TikTok returned a security-check page. No login, CAPTCHA or anti-bot bypass is attempted. Live coverage should be checked again from the deployed hosting region before advertising automatic support.

Gift photos are automatically prepared on the device before upload. The picker accepts JPEG, PNG and WebP originals up to 20 MB and 20 megapixels, preserves proportions, and targets an upload copy at or below 450 KiB within 1600 × 1000 pixels. It never enlarges a photo or replaces the original on the device. A size readout shows the result; saving stays disabled until preparation succeeds. The server still independently decodes, bounds, strips metadata and re-encodes uploads, enforcing the existing 5 MiB transport and 512 KiB stored-file caps. Payment QRs bypass photo compression and retain lossless, full-resolution handling.

In the two-column wishlist editor, sharing and wishlist settings stick 72 pixels from the viewport top below the section tabs. The panel scrolls internally when expanded settings exceed the available height. At widths of 800 pixels or less, it returns to normal page flow so it cannot cover gift editing on a phone.

Open `/wishlists/new`, name the list, then add up to **10 items without an account**, or **20 with a free account**. A cash gift counts as one item, regardless of its receiving methods. Name an item with an optional estimated price in PHP, photo and HTTPS store link, or add a cash gift with an optional savings goal. A blank price is stored as null and omitted publicly; a provided amount appears as **Around ₱…**. Creators can keep, change or clear a price suggested by product autofill. Apply `202612090002_optional_wishlist_budgets.sql` before deploying this behavior; existing amounts are preserved. Each cash gift supports up to three provider-neutral receiving methods. Enter a wallet/bank label, recipient name and optional account number, confirm public visibility and optionally attach a receiving QR before saving. Empty methods are not displayed as guest controls until account details or a QR are present.

Anonymous creation opens a private editing page. Keep that editing link securely; the browser remembers the most recently created wishlist for 30 days. “Save to a free account” links the existing wishlist after Google sign-in, preserving its gifts, images, public URL, QR and original expiry. After linking, editing requires the owner’s account; an old private link redirects to the account editor. The `/wishlists/mine` dashboard recovers saved lists on another device. Signed-in owners can choose one fixed custom link per wishlist, such as `/asther`; names are unique and remain reserved after deletion. Drafts stay private, and existing long links and QR codes keep working. Public links cannot claim ownership or recover an anonymous list. Signed-in creation saves directly to the account. Legacy lists above the new cap retain every gift and permit editing/removal; new additions require available space. The database enforces limits under concurrent writes.

Share the **public** `/wishlists/[slug]` link or its downloadable PNG QR code. Visitors can browse, open store links, view/download payment QRs as PNGs and copy account details without signing in. Wishfully does not hold money, verify recipients, record contributions or confirm transfers. There are no reserve, bought or RSVP controls, and duplicate gifts remain possible. Anyone holding the public link can forward it.

The homepage uses the **Unwrapped** social preview. Published wishlist links use **Tied with a bow**, with the saved wishlist title and its chosen colors. Both follow the existing matte, rounded illustration style and render as 1200 × 630 PNGs with bundled Nunito typography. Long titles fit within the paper without clipping. Title/color changes produce a new image URL; previously shared messages may retain previews cached by the social platform. Only the public title and palette enter the personal renderer, never messages, gift photos or receiving details. Its endpoint checks publication, expiry and moderation on every request and prohibits shared caching.

“Create a Story image” in the editor and public sharing area offers twelve illustrated and minimal designs together in one gallery, with no style tabs, a live preview and a 1080 × 1920 PNG download. Each image contains only the public wishlist QR. Cash-gift payment QRs remain inside the wishlist. The account-free Soft fold export renders on the device. Account-only designs render through an authenticated, rate-limited server endpoint using bundled artwork and fonts. Personal exports are never stored and use private/no-store responses. Custom Story labels are sent only for that render, not saved to the wishlist. Save the image and upload it to Facebook or Instagram Stories; the public link can also be copied for a link sticker. Downloads do not extend the wishlist’s expiry.

The illustrated collection includes Unwrapped, Make a wish, From me, with love, The wish edit, Ribbon note, Sunny parcel, Signed with love and Little keepsake. The four minimal choices are The personal edit, Soft fold, Ribbon tag and After hours. These replace the previous six export layouts; existing downloaded images and wishlist links remain valid. Rounded typography, paper details and large scan areas follow the approved design previews. Formal designs remain removed. Creators can edit an occasion label, Story headline and personal note, choose a suggested label, hide optional text, or reset the text. An empty headline uses the wishlist name. These edits affect only the downloaded image and stay while the current page is open, including after closing/reopening the designer; they are not saved to the wishlist or server. Changing text or design reuses the loaded public QR and retains the chosen text and palette.

Creators can open **Customize wishlist** in the anonymous or account editor. The live preview and public page share the same components. Choose Unwrapped, With love, The wish edit, Little keepsake, Wish journal or After hours; one of six palettes; and Gallery or List. The wish edit is the only account-free public design and the default for new lists. The other five designs require a free account. Existing shared appearances stay visible, but saving any account-only design requires membership, including re-saving a legacy choice. Visitors can switch Gallery/List for their own browsing without changing the saved design. Illustrated covers use existing Wishfully artwork only. Product photos appear in the gift list, never in the hero. Images fit completely inside their frames without cropping or changing the card dimensions. Product galleries use two columns on phones; cash gifts have full-width space for readable receiving details and QRs. Longer titles scale down, artwork stays clear of the copy, and reduced-motion preferences disable decorative movement. Mixed wishlists have sticky All wishes / Gift ideas / Cash gifts tabs with keyboard navigation. Long gift descriptions expand on demand. Save applies the design to the existing public URL; Reset to saved discards an unsaved selection.

**Show estimated prices** and **Show cash-gift savings goals** are separate switches, both on by default. Hidden amounts remain editable privately but are replaced with null in the public database projection before reaching HTML or client components. The public view does not merely hide them with CSS. Descriptions, store links, uploaded photos and payment QRs stay unchanged. Appearance changes are authorized, revision-checked and atomic, preserve expiry, and are included in account exports.

All twelve Story layouts offer the same six color choices, for 72 combinations. A Story starts with the wishlist's saved palette; visitors and creators can override it for their own download. The override stays through design/text changes and closing/reopening the designer while the page remains open. It does not change the shared list. Thumbnails, preview and PNG use the same palette; the artwork keeps its brand colors, apart from the deliberately tonal ribbon in After hours. QR modules remain black against light paper, with their full quiet zones; only their size and orientation follow the design. No personal Story images are stored on the server. Soft fold is the only Story design available without sign-in and appears first for signed-out users. The other eleven designs are included with a free account. Locked designs show personalized, watermarked previews using the visitor’s title, text and color, with a placeholder QR. These 432 × 768 previews are rate limited and never stored or cached. Full-size images with the public wishlist QR remain protected by verified sign-in. Signing in returns to the selected design and restores the current tab’s Story text and color. Account-only public and Story designs are labeled “Free with an account.” All six palettes remain available without an account. Viewing a shared wishlist never requires sign-in, regardless of its saved design.

The list expires 30 elapsed days after creation. Editing or saving to an account does not extend it. Creators can permanently delete their lists. Account deletion hides linked lists and media immediately, with the existing 30-day cancellation period; wishlist expiry still applies. Account data exports include saved wishlist gifts and receiving details without management credentials. Scheduled maintenance removes expired content and orphaned photos; deletion tombstones prevent accidental revival during recovery, including account-cascade deletions. Apply all migrations through `202612080001_wishlist_delete_revision.sql` before using this feature. Payment QRs use lossless WebP storage without cropping/resizing; PNG downloads preserve their pixels. Existing event records and Premium scope are preserved.

## Configuration later

Copy values from `.env.example` into your deployment secret store. The required backend values are the Supabase URL, publishable key and **server-only** service-role key. Optional integrations require:

| Integration                      | Configuration                                                                                                                                                                  |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Recovery, reminders and receipts | `DATA_ENCRYPTION_KEY`, `RESEND_API_KEY`, `EMAIL_FROM`                                                                                                                          |
| Wishlist account sign-in         | Supabase Google provider, exact callback allowlists, `ENABLE_GOOGLE_AUTH=true`; `DATA_ENCRYPTION_KEY` protects the pending sign-in cookie. See [setup](docs/GOOGLE_SIGN_IN.md) |
| Maintenance and monitoring       | `CRON_SECRET`; authenticated POST `/api/jobs` every five minutes; GET `/api/health`                                                                                            |
| Administration                   | `ADMIN_USER_IDS`; server-verified sessions and an explicit administrator allowlist                                                                                             |
| Launch mode                      | `NEXT_PUBLIC_ENABLE_EVENTS=false` at build time; enable only for the later event release                                                                                       |
| Maya checkout                    | `MAYA_PUBLIC_KEY`, `MAYA_SECRET_KEY`, `MAYA_ENVIRONMENT`, `ENABLE_PREMIUM_CHECKOUT`                                                                                            |
| Affiliates                       | Approved merchant rules in `AFFILIATE_RULES_JSON`, then `ENABLE_AFFILIATES`                                                                                                    |
| Public origin                    | HTTPS `APP_ORIGIN`, matching authentication redirect configuration                                                                                                             |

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
# Production browser checks with a temporary loopback HTTPS proxy:
TEST_DATABASE_IS_DISPOSABLE=1 npm run test:e2e:production
```

The production browser runner requires OpenSSL and a fresh production build. It generates a temporary self-signed certificate outside the checkout, binds only loopback ports 3100/3101, checks against the disposable backend, and cleans up the proxy and certificate afterwards. The local browser test context accepts this certificate; application HTTPS and origin enforcement stay enabled. Set `PORT` to another unprivileged port to move both test ports.

The repeatable, destructive-to-its-own-fixtures local recovery drill is documented in [operations](docs/OPERATIONS.md); run it only against the disposable local backend with app/cron writers stopped. `npm run test:backup` covers archive integrity, private backup Worker authorization/storage and production health monitoring. Scheduled encrypted production backups and recovery instructions are documented in [automated backups](docs/AUTOMATED_BACKUPS.md).

`test:launch:http` and `test:http` require the matching production build to be running with an HTTPS `APP_ORIGIN`. For local production verification use a non-production HTTPS origin such as `https://example.test`; local interactive development uses `npm run dev` and the local HTTP origin. Set `PLAYWRIGHT_CHANNEL=chrome` to use an installed Chrome instead of bundled Chromium. Database tests and browser fixtures require an explicitly disposable local backend. `test:e2e` additionally needs Playwright Chromium installed. Gitleaks 8.30.1 is a separately installed CLI; it is intentionally listed as an external binary in Knip. The [Verify workflow](https://github.com/ashcbrd/wishfully/actions/workflows/ci.yml) runs pinned actions, source checks, dependency/secret scans, database tests and production browser checks independently for wishlist-only and events-enabled builds. Match `NEXT_PUBLIC_ENABLE_EVENTS` between the build and its test run.

## Structure and design flexibility

Wishfully uses original geometric illustrations with gently rounded corners, matte grain, contrasting colour faces and transparent backgrounds, alongside matching hand-authored SVGs for small controls. [ICON_SYSTEM.md](docs/ICON_SYSTEM.md) records the size and accessibility rules; [ARTWORK_DIRECTION.md](docs/ARTWORK_DIRECTION.md) records the reference treatment, shared asset paths and generation prompts. Keep new artwork within this family.

`src/domain` contains pure validation and transformations. `src/server` contains protected adapters. Server actions orchestrate operations; PostgreSQL functions own authorization, quantity, entitlement and lifecycle invariants. `src/components/home` provides the reference-inspired expanding card hero, original sculptural artwork, scroll reveals, four photographic celebration scenes, reduced-motion support and clearly labeled interactive samples using scoped CSS Modules. See [the reference comparison](docs/REFERENCE_DESIGN.md) for the complete video mapping and design verification. `AppFrame` shares the Wishfully brand across host and guest navigation. Other `src/components` and `src/app/style.css` apply the same rounded Nunito typography, white surfaces, charcoal actions, lighter headings, blush panels and burgundy accents to working screens. Event content, versioned template identifiers and layout data remain separate from visual styling. A redesign should not move permission or reservation rules into components.

Future supplier checkout/dropshipping, agency teams/mobile apps and fully real-time 3D scenes remain separate releases, as required by the [product specification](https://chatgpt.com/space/page_de5b9ed9eadc8191b894ec149c67db91) and [implementation plan](https://chatgpt.com/space/page_9a62bc420f9481918e5c890122981005).

## Copy, guides and discoverability

`/guides` contains three first-party product guides: making a Christmas wishlist, adding cash gifts, and sharing the correct link or QR. Copy distinguishes private editing from public sharing, identifies optional fields, explains the 30-day expiry in Philippine time, and avoids claims about payment processing or gift reservations.

`SEARCH_INDEXING=false` keeps local/staging pages out of search. On the public deployment, a valid HTTPS `APP_ORIGIN` plus `SEARCH_INDEXING=true` enables the homepage and guides only. Personal lists and editing pages remain `noindex`. Canonical URLs and Open Graph/Twitter previews use the configured public origin; the generic `/share-image` never includes payment details. Add the real `SITE_OPERATOR_NAME` and `PRIVACY_CONTACT_EMAIL` for the privacy page. See [operations](docs/OPERATIONS.md) for the launch steps and remaining requirements.

## Website typography

Nunito is self-hosted through Next Font and used across the landing page, app screens, guides and controls. Headings use 800/700 weights and body copy uses lighter weights. The rounded type follows the logo's style; the generated logo itself is separate artwork. The variable WOFF2 is about 101 KB and includes the peso symbol and accented names. Browser rendering makes no font-provider requests. Source and license details are in [the font asset notes](src/app/fonts/README.md).

Story canvases wait for the document font before creating thumbnails or downloads. The generic social preview uses local static Nunito instances for compatibility with the server image renderer.

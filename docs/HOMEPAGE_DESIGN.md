# Wishfully application design

## Approved direction, 3 December 2026

The real Next.js application now uses the approved `wishfully-clean-preview` composition: white background, system typography, charcoal pill buttons and muted burgundy accents. The photographic scene stays behind fixed copy and actions. Birthday, wedding, child birthday and housewarming scenes change in place; the page does not slide horizontally. The matching gift card changes with each scene.

The approved project images are reused. They are generated illustrative assets, not photographs of actual users or verified merchant listings. Real event gift photos come from the host’s uploads. Sample images and product descriptions are never inserted into real event records automatically.

## Implementation

- `src/components/home/home-hero.tsx` renders the homepage and links to real draft, login, privacy and reservation routes.
- `celebration.tsx` manages four optimized Next.js images and motion. Users can pause or advance. Automatic transitions pause offscreen, in a hidden tab, while a sample dialog is open, or when reduced motion is preferred. Images must load before cycling begins.
- `sample-dialog.tsx` contains clearly labeled invitation-only and combined invitation/wishlist examples. RSVP and reservation choices are in memory, isolated by occasion, and reset on reload. Native dialogs provide focus containment and Escape dismissal. Changing the sample clears unrelated feedback.
- `home.module.css` scopes the landing composition. `src/app/style.css` styles working host and guest pages under the application shell. `AppFrame` provides distinct host and guest navigation using the same brand.
- The typed custom SVG component uses project-authored icons with consistent strokes. Superseded stationery components, unused illustration data and custom-font assets are removed from the active app.

The same event now has separate invitation-only and combined invitation/wishlist links. Invitation-only reads omit gift data and the full wishlist slug at the server/database boundary. This is a functional sharing change, not a hidden visual panel. See `CONTRACTS.md` for the link and authorization model.

## Local browser evidence

Checked the production app in Chrome, with a disposable local Supabase host and event:

- All four loaded scenes, automatic scene changes, manual advance, pause, matching gift cards and sample dialogs.
- Sample RSVP, gift reservation and cancellation, budget filtering, both invitation versions, Escape dismissal and fresh feedback when changing examples.
- Browser-local draft persistence across sign-in; authenticated save; gift creation; publication; separate invitation links.
- Signed-out RSVP through the invitation-only link; reservation of the final gift through the combined link; the disabled fully-reserved state; anonymous ownership in My reservations; cancellation.
- Responsive homepage at 390 and 320 CSS pixels, guest invitation at 390 pixels, and sample dialog at 320 pixels. The narrow gift controls were corrected to remove horizontal overflow, then rechecked: dialog client width and scroll width both 280 pixels.
- No errors or warnings in the final captured browser console log.

Saved evidence is in `docs/design-proof/`: `landing-desktop.jpg`, `host-event.jpg`, `mobile-home.jpg`, and `guest-mobile.jpg`.

The browser photo-upload check was blocked by the Chrome extension’s file-access setting. The application upload code was retained; this check is not reported as passed. The full authored Playwright suite, physical phones, screen-reader testing and OS-level reduced-motion emulation were not executed in this increment. Reduced-motion handling was reviewed in code. Public deployment and live provider activation remain separate release gates.

## Standalone free wishlist entry, 5 December 2026

The approved four-scene photographic hero, occasion interactions and event calls to action remain. A Free wishlist navigation link and a separate promotion below the hero open `/wishlists/new`. That flow uses the existing system typography, white surfaces, charcoal actions and burgundy accents. The public gift grid adapts from three columns to two and then one; photos use the app's existing product-image presentation. A compact editing page separates the private management link from public sharing and QR.

See `VERIFICATION.md` for the signed-out walkthrough, viewport evidence and file-picker limitation. New proof images: `design-proof/free-wishlist-desktop.jpg` and `design-proof/free-wishlist-mobile.jpg`.

## App page refinement, 5 December 2026

The approved homepage components and assets are unchanged. App routes now use a warm white canvas, clearer type hierarchy, compact icon-and-label introductions, charcoal actions and quiet burgundy details. The existing birthday image appears in photographic side panels on desktop sign-in and free wishlist creation. Mobile creation reduces decorative content so the form is easier to reach.

Invitation creation groups fields into occasion, guest welcome, gift preferences and visual style, alongside a paper-like preview area. The host editor has an anchor-based tools rail and distinct sharing cards for invitation-only and invitation-plus-wishlist links. The free wishlist editor separates its gift collection from public sharing, keeps the private editing warning prominent, and provides mobile section links. Utility pages use compact introductions, clearer account sections and meaningful empty states. Premium benefits and the free-launch availability message remain visible; paid features stay gated.

These are presentation changes. Server actions, authorization, public projections, storage, expiry and payment rules are unchanged. All existing landing component files match the pre-change backup. Reusable presentation components and the existing custom SVG path set avoid new UI libraries. Native labels, fieldsets, focus styles and reduced-motion overrides are retained.

Browser checks used Chrome with disposable local data. Creation, gift saving, draft preview, authenticated event saving, sign-out, guest RSVP and its private editing page worked. Layout checks included desktop, 390px app routes, and 320px login/invitation/free-wishlist entry pages. Checked widths matched viewport widths. The public free wishlist still contained zero forms. A product image was seeded through the local Storage API for visual review, not uploaded through the browser.

Proof images: `design-proof/app-create-wishlist.jpg`, `app-login.jpg`, `app-invitation-create.jpg`, `app-event-workspace.jpg`, `app-wishlist-editor.jpg`, `app-public-wishlist-mobile.jpg`, and `app-invitation-mobile.jpg`. See `VERIFICATION.md` for automated results and remaining coverage limits.

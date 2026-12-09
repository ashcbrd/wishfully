# Reference design implementation

## Branch and scope

Created `codex/celebration-reference` from the preserved `main` baseline (ef4c226). The checkout was not previously under Git. This is a local design implementation. It does not publish the app, activate providers, change database policy or remove any Free/Premium feature.

The user's latest video direction supersedes the earlier photographic-hero direction. The four approved celebration photographs remain in the occasions section and onboarding. The hero and app symbols now use original geometric stationery with matte grain and contrasting side faces in Wishfully's burgundy, blush and butter-yellow palette. See [ARTWORK_DIRECTION.md](ARTWORK_DIRECTION.md) for the current six-asset family and exact prompts.

## Full video comparison

Reviewed the complete 29.45-second, 1600 × 1200, 60fps desktop reference (`main.mp4`). Inspected the complete sequence plus denser frame sheets around transitions and full-size hero frames.

| Reference timing | Observed design/motion                                 | Current Wishfully treatment                                                                              |
| ---------------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| 0–1s             | White hero and tilted card stack                       | Existing wishlist promise and original yellow/pink/burgundy stack                                        |
| 1–2.5s           | Copy exits; artwork expands                            | Native scroll, bounded follow-through, transparent logo with artwork-edge contrast                       |
| 2–5.5s           | Dimensional floating objects                           | Existing rendered stationery, envelope and gift artwork                                                  |
| 5.5–6.5s         | Rounded white section rises                            | Existing overlap with the preview action kept reachable                                                  |
| 6.5–11.5s        | Demos change internally while the cards remain in view | Repeating three-phase gift and cash demos, reading holds, progress tracks and persistent preview actions |
| 12–14.5s         | Oversized heading and moving inline objects            | Masked text lines and independently turning envelope/heart                                               |
| 15–17s           | Offset cards with dimensional details                  | Staggered setup cards, moving artwork and arriving name/detail/link notes                                |
| 17.5–18.5s       | Statement with inline object                           | Line reveals and rotating inline heart                                                                   |
| 19–22.5s         | Numbers, image blocks, labels                          | Factual 1 link, 0 guest sign-ups and 10 anonymous gifts; count, artwork, label and separator motion      |
| 23s              | Staged social proof                                    | Four approved occasion scenes and real sample controls, without invented testimonials                    |
| 24–25.5s         | Minimal FAQ                                            | Staggered rows, custom-styled semantic disclosures and height transitions                                |
| 26–27.5s         | Closing CTA and sculpture                              | Blush panel, masked heading and independently timed sculpture layers                                     |
| 28–29s           | Video loops to hero                                    | Back-to-top link; no forced scrolling or page loop                                                       |

The video supplies the composition and motion language, not its branding or analytics claims. System Apple/Helvetica fonts meet the earlier font preference. No third-party icon library, motion library or WebGL runtime was added. The objects are transparent rendered assets animated with CSS, not live 3D meshes.

## Engineering and accessibility

Presentation remains in scoped CSS Modules and small React components. The native-scroll controller schedules at most one pending frame and cleans up listeners, observers and animation frames. Content remains visible without enhancement. Reduced-motion preferences remove the pinned transition, reveal effects, floating motion and automatic photographic transitions. Play/pause buttons were removed at the user’s request. Automatic motion remains, with operating-system reduced-motion support. A single observer suspends offscreen lower loops; focus within a demo, dialogs, hidden tabs and reduced-motion preferences are respected. Hidden hero actions are removed from the focus path through visibility. Native dialog/FAQ semantics, focus restoration, Escape dismissal and existing server-side security boundaries remain intact.

App pages share lighter typography, white surfaces, blush accents and matching action shapes. Existing invitation template IDs, local drafts, authentication, price/reservation rules, free wishlists and Premium entitlements are unchanged. No schema migration is needed.

## Historical artwork provenance, initial implementation

The following prompts describe the superseded realistic-paper artwork. The current geometric artwork and final prompts are documented in [ARTWORK_DIRECTION.md](ARTWORK_DIRECTION.md). The initial three transparent cutouts used built-in image generation and WebP encoding with Sharp at quality 88. No image-search assets or reference-brand assets were copied.

### envelope.webp

Use case: stylized-concept. Asset type: high-end website 3D object cutout, original Wishfully celebration stationery. Style: beautifully art-directed Cinema 4D / Octane studio render, sculptural yet realistic materials, finely textured paper, satin, subtle fine film grain. Warm cream, rich wine burgundy #702d44, blush pink #ed91b2, tiny butter yellow accents. Soft large area lights, convincing contact shading and depth, no floor or background, isolated with genuine transparent alpha. No text, no logos, no watermark, no people, no flat vector style, no cartoon outlines. Fill the square canvas with generous safe margins, a complete unclipped object, premium editorial design. Subject: a single oversized blush pink paper envelope, three-quarter front view, tilted slightly clockwise, with its triangular flap opened upward, a thick warm white blank invitation card emerging halfway from it. Deep burgundy lining just visible at the top. A small sculptural burgundy wax seal on the front embossed with a simple heart. Beautiful tactile paper folds, softly rounded corners. Card is entirely blank with no decoration. Envelope and card feel tangible, coherent geometry, crisp refined silhouette. No additional objects.

### gift.webp

Use case: stylized-concept. Asset type: high-end website 3D object cutout, original Wishfully celebration stationery. Style: beautifully art-directed Cinema 4D / Octane studio render, sculptural yet realistic materials, finely textured paper, satin, subtle fine film grain. Warm cream, rich wine burgundy #702d44, blush pink #ed91b2, tiny butter yellow accents. Soft large area lights, convincing contact shading and depth, no floor or background, isolated with genuine transparent alpha. No text, no logos, no watermark, no people, no flat vector style, no cartoon outlines. Fill the square canvas with generous safe margins, a complete unclipped object, premium editorial design. Subject: a single ivory square gift box viewed from above and three-quarter front view, gently tilted, tied with a luxurious sculptural deep burgundy satin ribbon and generous dimensional bow. One short ribbon tail curves outward elegantly; pale yellow lid edge. The lid sits slightly lifted above the box, just a small gap, bow attached to lid. All surfaces and ribbon loops physically coherent. Elegant joyful object with subtle textured paper, rich satin highlights, realistic folds. No additional objects.

### heart.webp

Use case: stylized-concept. Original Wishfully website art asset. A single dimensional sculptural heart-shaped loop, an open hollow heart with thick softly rounded bevels, like a beautiful solid pink ribbon bent into a heart. Three-quarter perspective, rotated slightly counterclockwise, front surface rich blush pink, side and underside deep burgundy, softly lit with a subtle warm buttery reflected highlight. High-end Octane/Cinema 4D editorial render, realistic tactile matte-satin material with extremely fine grain, polished studio area lighting, sharp refined silhouette. Full object centered and entirely unclipped, ample transparent margin. Genuine transparent alpha background. No backdrop, no floor, no shadows on a background, no text, no logo, no extra objects. Joyful, sculptural, sophisticated.

## Verification

Completed local checks: TypeScript, ESLint, import boundaries, Knip, zero duplicate-code findings at the repository threshold, 16 unit tests, three backup-integrity tests, production build, Prettier and redacted Gitleaks scan. The production HTTP suite passed host/guest export isolation, CSP/cache/referrer headers, QR/calendar, disabled checkout, maintenance/health and standalone wishlist isolation, expiry and photo cleanup.

Chrome review covered the 1680px desktop viewport, 390px phone viewport and 320px narrow viewport. No document-width overflow was observed. Checked the expanding hero, staged reveals, complete feature-card layout, all four occasion selectors, next/pause controls, FAQ expansion, free-wishlist and invitation routes, invitation-only sample, combined sample, RSVP/undo, budget filtering, gift reservation/cancellation, keyboard focus and Escape dismissal. Fixed tilted-card/copy overlap, narrow navigation wrapping and placement of the artwork pause control below the fixed header. All images observed loaded without broken-image results.

Reduced-motion and non-enhanced fallbacks were reviewed in source. Physical devices, OS-level reduced-motion emulation and screen-reader behavior were not tested in this increment. This is local design verification, not a claim of release approval or security certification. Existing external release gates remain in IMPLEMENTATION_STATUS.md.

Screenshots: [desktop hero](design-proof/reference-hero-desktop.jpg), [expanded artwork](design-proof/reference-artwork-desktop.jpg), [feature cards](design-proof/reference-features-desktop.jpg), [mobile hero](design-proof/reference-hero-mobile.jpg), [free wishlist form](design-proof/reference-free-wishlist-desktop.jpg).

## Control-system refinement

The reference-inspired composition now uses one flat, underlined tab component for invitation modes and occasion selection. Buttons use a shared 12px corner radius and 44px minimum utility-control height. Active navigation uses the same underline treatment. Media and close controls use neutral bordered rectangles; functional controls do not float or cast hover shadows.

The original monoline controls have now been superseded by Wishfully’s own paper-and-ribbon icon family. Large placements use transparent sculptural symbols; 18–24px controls use hand-authored filled SVGs on a 24-unit grid. Envelope folds, asymmetric gift ribbons, a heart calendar and paper-loop links connect the icons to the hero artwork. Privacy pages use a heart wax seal. Select chevrons share one original SVG asset. Decorative page symbols no longer sit inside button-like frames. Circular avatars and round seating tables retain their semantic shapes. Small interface labels are at least 12px. The complete rules, asset paths and built-in generation prompts are in [ICON_SYSTEM.md](ICON_SYSTEM.md).

ChoiceTabs owns tab/tabpanel relationships, a single tab stop, arrow-key wrapping, Home/End and automatic activation. Occasion playback pauses while focus is within the section. Short occasion labels keep all four choices visible at 320px without page overflow. These changes affect presentation and local sample interaction only.

Verification for this refinement: type checking, lint, boundary/unused/duplicate checks, 16 unit tests, three backup checks and production build. Manual Chrome checks covered tab selection, arrow wrapping, Home/End, Tab-to-panel focus, selected-panel ARIA relationships, invitation-only versus combined sample content, Escape dismissal, matching app navigation, and desktop/390px/320px layouts. The 320px tab row measures 281px within 284px of available content width. No new dependencies, service/API changes or schema changes.

Control refinement screenshots: [desktop selectors](design-proof/control-system-desktop.jpg), [320px occasion tabs](design-proof/control-system-mobile.jpg), [application navigation and icons](design-proof/control-system-app.jpg). Formatting and secret scan also passed; no browser console errors were observed in the final production preview.

## Clear product copy

The homepage leads with “The gifts you’d love. One wishlist to share.” Supporting copy explains adding gifts and store links, sharing by link or QR code, and creating event invitations with guest replies. Headings and actions name the actual task. Avoid vague feature descriptions and em dashes.

Keep the two flows distinct. A free standalone wishlist needs no account and lets people browse gift ideas and store links. It does not reserve gifts, verify purchases or prevent duplicates. Event invitations require a host account and support RSVP, with an optional wishlist that supports guest reservations. An event with a wishlist provides both invitation-only and invitation-with-wishlist links. Guests do not sign in.

The homepage now previews all three views accurately: standalone wishlist, invitation only, and invitation with wishlist. Standalone samples have no RSVP, reservation or budget-filter controls. Event samples retain their in-memory RSVP, budget filtering, reservation and cancellation interactions. Sample copy states that reservations are not purchases and explains the actual privacy limits. Page metadata, creation forms, sign-in and editor prompts follow the same vocabulary.

Longer hero copy has additional space above the animated panels. The closing artwork follows the text in normal flow on phones and tablets, preventing longer copy from covering buttons. The approved artwork, icon family, colours and motion remain in use.

## Custom form surfaces

All visible controls use the Wishfully design system. `src/components/controls` provides `Select`, `DateTimeField`, `ColorField`, `FileField` and `FormSurface`; new screens should use these instead of browser-native popup UI. White surfaces, burgundy focus/selection states, blush option highlights, original glyphs and the existing control radius carry through to their menus and dialogs. Numeric inputs keep keyboard entry with native spin buttons removed; checkboxes and disclosure indicators are custom styled.

`Select` uses an explicit accessible name, a listbox, active-descendant keyboard navigation, typeahead and commit/cancel behavior. Calendar dialogs provide a roving date grid, arrow/week/month/year navigation and custom 24-hour Philippine time entry. Colour dialogs offer the brand palette and hex entry. The underlying semantic dialog supplies focus containment; its entire visible surface is custom. The hidden upload input opens the OS file chooser, which cannot be replaced by page code.

Form values are submitted through non-visible proxy fields. The shared field hook synchronizes selection, form reset and the `wishfully:restore` event used by browser-draft and server-error restoration. `FormSurface` checks constraints, announces an inline message and focuses the visible control instead of displaying browser validation bubbles. Server-side validation and authorization remain authoritative. Custom fields use explicit accessible names and separate visible field captions, avoiding multiple labelable controls inside one HTML label.

Keyboard behavior follows the [WAI-ARIA select-only combobox example](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/) and [date-picker dialog example](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/). Physical-device and screen-reader validation remains outstanding; these references do not constitute accessibility certification. Verification and limitations are recorded in `IMPLEMENTATION_STATUS.md`.

## Motion quality re-review, 6 December 2026

Replayed the local reference video and compared the overview and dense transition frame sheets against the running app. The previous implementation compressed straightening, expansion and headline exit into one short interval. It also changed card width and top on scroll, combined moving children with large drop-shadow filters, and changed the initial layout during hydration. These differences made the motion feel abrupt despite broadly matching the reference composition.

The hero now uses overlapping stages: straighten the panels, expand the artwork, move the objects through the scene, then reveal its caption. A time-based 90ms visual response follows native scrolling without intercepting wheel or touch input. Geometry is cached on resize/content changes. Frame updates change scoped transform/opacity inputs, with no per-frame layout reads or card width/top writes. The controller stops when settled and cancels work in hidden tabs. Decorative loops pause outside the viewport, in hidden tabs and when a sample dialog is open.

The copy and stack occupy normal flow before enhancement, so hydration no longer moves the stack. The white section below now spans the viewport and rises over the scene with rounded corners. Desktop navigation loses its large white backing over the artwork; phones keep a burgundy backing for legibility. The gift, orb, ticket and spark positions leave the caption clearer space. Section entrances share an eased timing curve and feature cards retain their stagger.

Occasion photographs now overlap with a 620ms opacity transition and a restrained 900ms position/scale transition. Removed the sequential leaving/arriving timers and image blur. Manual tabs and automatic playback use the same transition. Existing pause, focus, visibility and loading guards remain.

Opening a sample explicitly preserves the underlying scroll position after native dialog autofocus. Native keyboard checks confirmed that opening and closing the sample kept the same scroll position and returned focus to the visible trigger. Locator-driven automation refocused the transformed trigger and scrolled it before activation, so final focus verification used native key input.

The reference remains a compositional and motion direction. Wishfully retains its own typography, colours, copy and transparent rendered artwork. These changes do not turn the objects into live 3D meshes or establish frame-rate parity with the reference. Timing tests cover bounded stages, reversal and equivalent mathematical response at simulated 60/120/144 Hz; they are not device performance benchmarks. Reduced-motion layout is applied directly by CSS before hydration and was reviewed in source. Safari, physical devices and assistive-technology checks remain outstanding.

Visual evidence: [desktop hero](design-proof/motion-hero-desktop.jpg), [expanded desktop artwork](design-proof/motion-artwork-desktop.jpg), [expanded 320px artwork](design-proof/motion-artwork-mobile.jpg).

## Lower-section choreography, 6 December 2026

Revisited the reference's 6–27.5 second sequence, including quarter-second frames around the editorial heading and three cards. The previous lower sections shared a whole-block fade/translation. This pass gives each section a sequence derived from its content.

| Section                       | Motion                                                                                                                                                                                                                              |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Wishlist and invitation demos | Gift tiles rise and scale in with separate delays, followed by the sharing strip. The invitation paper has its own smaller rotation and rise. No RSVP or gift reservation is simulated automatically.                               |
| Large editorial heading       | Authored lines reveal through masks, followed by the envelope and heart growing into place. Decorations sit outside the text on desktop and above it on narrower screens. Complete text remains in the heading.                     |
| Three feature cards           | Cards rise with a small settling rotation and stagger. Their illustrations arrive independently. Phone entrances use less travel and no extra settling rotation.                                                                    |
| Statement and factual rows    | Statement lines reveal separately. Each row stages its illustration, number and explanation, while the divider draws across. The existing 30-day counter starts with the number's entrance; restored content keeps its final value. |
| Occasions                     | The photographic frame enters with a small scale change, followed by its product caption. The existing four-photo crossfade and user playback controls remain.                                                                      |
| FAQ                           | Rows enter with short travel. Supporting browsers interpolate open/closed answer height, opacity and content visibility; other browsers retain the standard semantic disclosure.                                                    |
| Closing panel                 | The panel settles into place, its heading reveals by line, and the stationery enters as a separate layer. Existing decorative playback remains paused offscreen.                                                                    |

The reusable `RevealLines` component and section observer replace duplicated reveal logic. One-shot entrances use CSS transforms and opacity; there is no additional scroll loop or animation dependency. Already visible server content remains visible during hydration. Focus entering a section immediately completes its entrance so controls never wait for delayed motion. Reduced-motion settings disable the entrances, counter and disclosure transitions. FAQ height interpolation is feature-gated; see the [details-content reference](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/::details-content). This is presentation work; product behavior and the Free/Premium scope remain intact.

Production proof: [editorial heading and cards](design-proof/lower-motion-desktop.jpg), [factual rows](design-proof/lower-motion-facts.jpg), [320px headline and card](design-proof/lower-motion-mobile.jpg). These stills show final composition; the local preview shows the entrance timing. Formatting and the redacted secret scan passed. Physical-device timing and assistive-technology validation remain pending.

## Art-style alignment, 6 December 2026

The reference scene uses bold geometric extrusions, flat colour faces, contrasting sides and visible stippled shadows. The earlier satin ribbons, soft wax and photographic paper did not match that material direction. The current family replaces them with crisp matte geometry while retaining Wishfully’s invitation/gift subjects and burgundy, blush and yellow palette. The same envelope and gift files now serve the hero and app symbols; sharing links, the event calendar and privacy badge follow the same treatment. The hero backdrop is flat wine, and a geometric textured disc replaces the glossy sphere. The envelope note uses live system-font text.

The six assets were created with built-in image generation and encoded as transparent WebP. Exact prompts, references, dimensions and paths are in [ARTWORK_DIRECTION.md](ARTWORK_DIRECTION.md). Existing small custom SVG controls and photographic products/people remain. Existing hero and lower-section animation controllers were preserved, with the disc’s pause selectors updated.

Production proof: [expanded hero](design-proof/artstyle-hero-desktop.jpg), [feature cards](design-proof/artstyle-features-desktop.jpg), [closing panel](design-proof/artstyle-closing-desktop.jpg), [320px hero](design-proof/artstyle-mobile.jpg), [320px wishlist page](design-proof/artstyle-wishlist-mobile.jpg), [privacy badge](design-proof/artstyle-privacy-desktop.jpg). These show the reference-inspired art direction in Wishfully’s identity, not pixel identity with the reference or live 3D geometry.

## Two ways to use Wishfully, 6 December 2026

The previous grey card-within-card demos and formal serif invitation did not share the hero’s geometric editorial language. The replacement uses open columns, flat yellow/blush stages, contrasting paper layers, larger system-font typography and the approved link/envelope artwork. The headphone photograph comes from the existing product library. Copy and real creation links sit below each scene instead of inside another panel.

Both paper previews are semantic buttons. The existing custom tabs switch invitation-only and invitation-with-wishlist modes; the previews use the existing sample dialog. The free wishlist remains browse-only. Decorations sit behind the paper, never over the preview labels. Labels are at least 12px; the tab-panel focus ring is inset to remain visible inside the clipped scene. Pointer hover gently straightens the paper; reduced-motion preferences disable this movement. The same observer handles the staggered entrances.

Implementation lives in `WaysToUse` and its scoped CSS module. Removed superseded demo markup, style rules and the old paper-entry keyframes. No new animation controller, package, generated image or business rule was added.

Production proof: [desktop compositions](design-proof/two-ways-desktop.jpg), [tablet layout](design-proof/two-ways-tablet.jpg), [320px wishlist preview](design-proof/two-ways-mobile.jpg). Browser checks also exercised free-wishlist, invitation-only and combined previews, tab keyboard navigation and Escape dismissal. See the dated status increment for checks and remaining limits.

## Brand artwork, 7 December 2026

The site logo uses a simpler dimensional w with the existing lowercase burgundy wordmark. Its matte pink front, coral depth and restrained yellow edge follow the heart and link illustrations in the second-section artwork. The replacement removes the earlier bow above the w. The source is a transparent 2166 × 726 PNG. `BrandLogo` shares it across the landing and application headers/footers; CSS supplies the homepage white contrast version without introducing a background. The image is delivered through Next Image.

Master and complete generation prompt are in `../wishfully-brand/wishfully-logo-section-style-v3.png` and `../wishfully-brand/wishfully-logo-section-style-v3-prompt.txt`, relative to the project root. The earlier masters are preserved for reference.

## Rounded typography update, 7 December 2026

At the user's request, Nunito replaces the previous Apple/system font stack. Main headings use weight 800 and compact titles use 700, with lighter paragraph and input weights for reading. Tracking is relaxed slightly for the wider rounded forms. This extends the wordmark's rounded style to interface text without treating the generated wordmark as an identifiable font. Existing artwork, color and section composition remain. Formal Story headlines keep the serif treatment selected by that design family. Font source, license and delivery notes are in `src/app/fonts/README.md` relative to the project root.

## Unified Story gallery, 7 December 2026

The previous geometric illustrations and their original corners/shadows are restored; the experimental softening is not part of the website. Nunito remains the chosen typeface. The Story designer shows all six designs in one gallery, without style tabs: four Illustrated compositions and two Minimal compositions. The Formal family and its unused rendering branch are removed. This supersedes earlier mentions of Formal Story headings.

The gallery uses three columns on desktop and two on phones, with consistent image ratios, readable labels and custom selected/focus outlines. Essential uses warm paper, centered rounded headlines and a centered QR. Color note uses a solid accent field, left-aligned type and a light lower QR panel. Both keep personal labels, the six existing palettes, readable text boxes and the unmodified public QR. The transparent logo and four illustrated Story designs are unchanged.

## Subtle illustration edge rounding, 8 December 2026

The user approved rounding the existing illustrations while keeping the current design. All six shared raster illustrations now have small curved corner joins and softened tips. The original subjects, composition, colored faces, matte grain and dimensional construction remain. The same assets appear in hero/lower-page art, page symbols, empty states and illustrated Story exports. The existing paper props and decorative stars have matching small corner curves; layout coordinates, transforms, motion timing and shadow treatment remain.

This is a precise edit of the original set. It supersedes the previous sharp-edge restoration without reinstating the rejected broader softening or changing the rounded Nunito typography. The logo, photographs, small interface glyphs, controls, six-design Story gallery and two Minimal layouts retain their existing treatment. See [the comparison](../../wishfully-artwork/soft-edges-v2/preview.html) and [artwork notes](ARTWORK_DIRECTION.md).

# Launch UI visual audit

7 December 2026. This review identifies treatments that feel generic or assembled from a template. Appearance alone does not establish how a design was made.

## Scope and outcome

Reviewed 31 launch page states at 1440px and 390px in local production Chrome, including anonymous and account-owned wishlists, real local email-code sign-in, empty/populated editors and public lists, validation, unavailable links, guides, privacy, account settings and the admin access gate. All 62 captures had no horizontal overflow. Routes that use the application shell rendered one shell each. The landing page uses its own layout.

The saved-wishlist notice shown in the user's screenshot was fixed during this review. The oversized cream box is now a compact row with a muted context label, the wishlist name and a separate Continue editing action. Its accessible name and private destination remain intact. Other findings below are recommendations, not completed redesigns.

## Prioritized findings

| Priority | Surface                                                    | Observed issue                                                                                                                                                                                           | Recommended direction                                                                                                                                                                                                     |
| -------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| High     | Public wishlist, gifts without photos                      | A small gift/envelope symbol sits in a large 4:3 pale placeholder inside another rounded card. Repeated across items, the empty artwork area dominates the actual gift details.                          | Give gifts without photos a compact layout. Reserve large image areas for uploaded photos. Keep the existing custom artwork as a small supporting detail.                                                                 |
| High     | Sign-in while saving an anonymous wishlist                 | The cream/brown rounded notice repeats the exact visual pattern rejected in the creation screen. Routine account-linking context looks like a warning.                                                   | Use a short contextual line near the form, with the same restrained treatment as the revised saved-list row.                                                                                                              |
| High     | Empty public wishlist and unavailable public/private links | Large pink panels, centered copy and generous padding make these states feel like interchangeable promotional cards. Empty and unavailable states have different purposes but almost the same treatment. | Use compact, purposeful state layouts. Separate an empty list's waiting message from an unavailable link's recovery actions.                                                                                              |
| Medium   | Public wishlist sharing footer                             | A large lavender rounded container surrounds already-grouped share controls, QR details and a second primary action for creating a list. The wrapper adds visual weight without clarifying the groups.   | Keep the recently improved control spacing. Flatten the outer wrapper and separate sharing from the create-your-own prompt with spacing or a rule.                                                                        |
| Medium   | Email-code verification                                    | Verify and continue and Continue without signing in both use the same filled dark button. Their equal emphasis obscures the intended next step.                                                          | Keep verification as the primary action; use a secondary treatment for leaving the flow. Apply the same hierarchy when the resend form opens.                                                                             |
| Medium   | Password reset                                             | One field and one button remain inside a rounded bordered form, while the main sign-in, report and account forms are already flat.                                                                       | Match the flat authentication form treatment and sizing.                                                                                                                                                                  |
| Medium   | Shared utility-page introductions                          | Sign-in, code verification, account, report and unavailable pages repeatedly use artwork, an uppercase eyebrow and a large title. The repeated structure makes distinct tasks feel templated.            | Use smaller, task-specific headers for utilities. Keep larger illustrated introductions where they help creation, discovery or celebration.                                                                               |
| Lower    | Shared feedback                                            | The email-code error uses a padded pink panel. Private-link and cash-detail copy confirmations also inherit global colored status styling in source, unlike the compact sharing confirmation.            | Use one consistent inline treatment for local feedback. Retain strong, readable errors near the affected control and reserve large panels for page-level failures. Verify each feedback state before changing shared CSS. |
| Lower    | Cash-gift notes                                            | When the creator writes “Any amount is appreciated.” as a note, the same text appears again as the fixed cash-gift caption. This was reproduced with the audit fixture.                                  | Avoid redundant fixed copy when equivalent owner-provided context is already present. Do not suppress arbitrary personal messages.                                                                                        |
| Lower    | Empty My wishlists dashboard                               | The layout is already flat, but several explanatory paragraphs and a small isolated creation action make the empty state feel unfinished.                                                                | Give the first-list action clearer placement and condense supporting explanation. No additional card is needed.                                                                                                           |

## Areas to retain

- Preserve the approved landing artwork, palette and Story compositions. They provide the app's distinctive visual identity; the strongest problems are in supporting task states.
- Keep the editorial guide index and plain article layouts. They no longer rely on generic card grids.
- Keep the flat report form and divided account settings. The global card CSS does not describe their final rendered appearance because page-specific styles override it.
- Keep the editor's compact item rows, custom controls and recently improved sharing-control groups. Address feedback and hierarchy without rebuilding the whole editor.
- Keep the privacy page's constrained reading width. This audit found no reason to wrap its text in more containers.

## Evidence and implementation pointers

Representative captures use synthetic lists and a synthetic account. Test records were removed after verification; their public QRs intentionally no longer resolve.

- [Saved-list row, desktop](design-proof/saved-wishlist-prompt-1440.png) and [mobile](design-proof/saved-wishlist-prompt-390.png).
- [No-photo public gift cards and sharing wrapper](design-proof/visual-audit-public-1440.png).
- [Account-linking notice](design-proof/visual-audit-login-linking-390.png).
- [Email-code action hierarchy and error](design-proof/visual-audit-email-code-error-390.png).
- [Empty public wishlist](design-proof/visual-audit-public-empty-390.png) and [unavailable wishlist](design-proof/visual-audit-unavailable-390.png).
- [Password-reset form](design-proof/visual-audit-password-reset-390.png).

Relevant implementation: `src/components/free-wishlist/gift-card.module.css`, `sign-in.tsx`, `unavailable.tsx`, `cash-gift.tsx`, `private-link.tsx`; `src/components/page-intro.tsx`; `src/app/login/code/page.tsx`, `auth/reset/page.tsx`, `wishlists/[slug]/page.tsx`, `wishlists/mine/page.tsx` and the applicable selectors in `src/app/style.css`.

## Coverage limits

This is a visual review, not a judgment that every rounded corner or colored surface is inherently undesirable. Recommendations concern hierarchy, repetition and proportion within the approved design system.

Invitation and Premium routes remain disabled and were not visually audited. The authenticated admin console and generic error boundary were source-reviewed only. Story compositions retain their recent dedicated review rather than being counted among these 31 page states. The account's authenticator enrollment and destructive confirmation states were not exercised. This run did not audit motion timing, physical devices, Safari/Firefox, live providers or social-platform rendering.

# Application contracts

## URLs

| Surface                                  | Authorization and behavior                                                                       |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `/new`                                   | Anonymous local draft/preview; authenticated save; no publication clock until publish            |
| `/events/[id]`                           | Host/co-host event access; revision-protected writes; gift activity excluded                     |
| `/w/[slug]`, `/wishlist/[slug]`          | Published/current event; optional household invite bearer; no guest account                      |
| `/manage/[token]`                        | Scoped gift credential; GET reads only; POST action required for state changes                   |
| `/respond/[token]`                       | Scoped RSVP credential; deadline/access rechecked for edits; own published seats only            |
| `/reservations`                          | Current anonymous session; no cross-session reads                                                |
| `/recover`                               | Generic response; sends only to previously associated address; optional provider configuration   |
| `/api/events/[id]/export`                | Host/co-host authorized; excludes reservation identities and all management credentials          |
| `/api/account/export`                    | Authenticated account owner; no gift buyer identities                                            |
| `/api/media/[id]`                        | Authorized host or permitted guest; private object path resolved on server                       |
| `/api/qr/[slug]`, `/api/calendar/[slug]` | QR encodes a share link; calendar requires invitation access                                     |
| `/go/[id]`                               | Current invitation access; safe retailer/approved affiliate redirect; does not record a purchase |
| `/api/payments/webhook`                  | Notification hint only; verifies known transaction through provider server                       |
| `/api/jobs`                              | POST only, constant-time bearer-secret comparison                                                |
| `/api/health`                            | Authenticated operational status; no guest data                                                  |
| `/admin`                                 | Explicit administrator plus production MFA; redacted operational views                           |

`/i/[invitation_slug]` is the invitation-only view of the same event. The slug is independently generated, distinct from the combined invitation/wishlist URL. Its server-only read returns no gifts, gifting deadline or full-link slug. Changing `/i/` to `/w/` or `/wishlist/` does not reveal the wishlist. Calendar and QR requests use `view=invitation` for this link. Its RSVP wrapper delegates to the existing RSVP routine so access, expiration, household limits, locking and deduplication stay identical across both views. Both links are forwardable bearer links; this does not promise recipient identity verification.

## Database boundaries

Authenticated clients can insert only allowed event/item columns. They cannot set entitlements, lifecycle clocks, private RSVP credentials or reservation records. Every RPC has explicit role grants. Guest mutations are service-role-only so public clients cannot bypass application rate limits. Legacy uncredentialed RSVP creation was removed after the credentialed flow replaced it.

Event updates carry an expected revision. Layout saves carry their own revision. Reservation retries reuse a token and never add quantity twice. Purchased reservations must be corrected to reserved before cancellation. Canceled reservations cannot be resurrected. Published gift identities are immutable uniformly, avoiding a status-dependent edit oracle.

All monetary values are integer centavos in persistence. External prices are snapshots, not retailer guarantees. Maya settlement validates the stored reference, provider ID, currency and exact amount. Premium is event-specific and never implies platform-confirmed gift purchases.

## Extensibility

Visual components may be rearranged without changing SQL authority. New templates receive new version identifiers; published versions must remain renderable. Runtime request schemas remain mandatory when adding fields. New agencies/commerce require their own organization/order boundaries and migrations; do not overload anonymous reservation state as payment or fulfillment state.

## Standalone free wishlists

| Surface                    | Authorization and behavior                                                        |
| -------------------------- | --------------------------------------------------------------------------------- |
| `/wishlists/new`           | No account; rate-limited creation; 30 days starts immediately                     |
| `/wishlists/edit/[token]`  | 256-bit private bearer; hashed server lookup; revision-checked edits and deletion |
| `/wishlists/[slug]`        | Separate 144-bit public link; browse only, no guest commitment actions            |
| `/wishlists/[slug]/report` | Rate-limited abuse report; submission alone never hides a list                    |
| `/api/wishlist-qr/[slug]`  | Live-list check; encodes only the public URL; optional attachment download        |
| `/api/wishlist-image/[id]` | Active ready photo of a live unblocked list only; no-store response               |

All standalone tables and functions are service-only with RLS and explicit revocations. They never join reservation tables. Private writes authenticate the hashed editing bearer inside a row-locked SQL function and compare the expected list revision. An atomic 30-gift cap applies even under competing requests. Creation retries reuse the same bound credential and slug. Edits do not extend the immutable creation-based expiry. Public reads return an explicit allowlist of fields without the editing hash.

Images are decoded and re-encoded, stored privately, and exposed only after a two-phase ready transition. Replacements and deletions leave orphan manifests until storage removal succeeds. A lost completion response does not cause immediate deletion of a possibly committed photo. Pending uploads age out after one hour. Expiry denies access before scheduled deletion runs. Delete is immediate and permanent; this standalone flow has no event grace period, upgrade or email recovery. Shared public links are forwardable, and possession of an editing link authorizes changes.

## Launch gate and cash gifts, 7 December 2026

`NEXT_PUBLIC_ENABLE_EVENTS` must equal `true` at build time to expose the preserved event experience. With its default false state, event pages/APIs return 404, server-action entry points reject calls regardless of the request URL, event notification delivery is paused, and Premium checkout/reconciliation stays disabled. Cleanup and authenticated administration continue. This is an application release gate, not a replacement for existing database ownership or entitlements. The service-role backend and existing authorized database APIs retain the future schema.

Standalone gifts now have immutable `kind: item | cash`. `price` is the PHP item price or optional cash savings goal in centavos (zero means no goal). Cash gifts have no product URL, variant, quantity greater than one or product photo. Their `payment_methods` are explicit public fields: random ID, provider label, recipient name, account text and current QR image ID. Management hashes are never in these projections.

All payment-method writes reuse the locked wishlist credential/revision boundary and enforce three methods per cash gift. QR upload reservations bind both gift and method. A product upload cannot consume a QR reservation or vice versa. Ready, current images are served only for live, unblocked lists. Pending/replaced/deleted images are not served and their manifests remain until storage deletion succeeds. The existing backup/media tooling includes QR WebP objects in the same private bucket.

Receiving QR uploads are decoded and re-encoded losslessly without resizing/cropping, strip metadata, retain a 5 MB source/20 MP decoding bound and a 512 KiB stored limit. Downloads convert to PNG without changing the decoded pixels. No QR payload is fetched or executed, and no provider/payment authenticity is claimed.

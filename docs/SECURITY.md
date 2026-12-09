# Security model and review boundaries

Verification target: OWASP ASVS 5 Level 2, as specified in the implementation plan. No certification or zero-vulnerability claim is made. This is an implementation/self-review record; a full requirement-level ASVS assessment and qualified independent review remain public-release gates.

## Assets and trust boundaries

Protect host sessions, household access credentials, RSVP personal data, anonymous reservation ownership, recovery addresses/tokens, private media, payment references/entitlements, service-role credentials and deletion records. Browsers are untrusted. Server actions authenticate/validate before invoking protected adapters. PostgreSQL RLS/column privileges and transactional functions remain the authoritative boundary for host authorization, reservation quantity and entitlement/lifecycle state. The service-role key can bypass RLS and must never reach clients.

Email and payment providers are separate trust boundaries. Redirects and incoming webhook bodies do not prove settlement. Maya transaction details are fetched with the server credential and compared to the stored amount/currency/reference. Unknown outcomes are reconciled or manually reviewed. Recovery payloads are encrypted with Node's standard AES-GCM implementation; address lookup uses keyed HMAC. Keys are not stored with database content.

## Threats and controls

| Threat                             | Control                                                                                                          | Evidence / remaining work                                              |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Cross-host/event access            | Database owner/co-host predicates, direct row checks for insert-returning, restricted columns                    | DB and HTTP tests; independent enumeration testing pending             |
| Guest impersonation by changing ID | Independent 256-bit bearer credential and hashed session; expiration checked on server                           | Wrong-credential/session and revocation tests                          |
| Last-unit oversubscription         | Event/item locks, atomic committed quantity calculation, idempotency token                                       | 50 competing writes, one success                                       |
| Host learning gift buyers          | No reservation table privileges; public projection excludes identities; exports have allowlists                  | DB forbidden reads and HTTP output checks                              |
| Session replay after cookie expiry | Server guest-session expiry in addition to Secure/HttpOnly/SameSite cookie                                       | DB TTL test; physical browser behavior pending                         |
| Token leakage                      | No-referrer, no-store, generic metadata, no token analytics; hashed or encrypted persistence                     | HTTP headers/output checks; edge log-redaction review required         |
| Malicious artwork/URLs             | Format/pixel/byte limits, decoding/re-encoding, private storage; HTTPS retailer URLs; no arbitrary remote import | Code review/domain tests; malicious upload corpus test pending staging |
| XSS/CSRF                           | React escaping, nonce script CSP, native Next server-action origin checks, no unsafe HTML/eval, POST mutations   | Boundary scan and HTTP CSP; deployed origin/CSRF abuse tests pending   |
| Hoarding/spam                      | Shared atomic IP buckets, session/hour reservation limit and database resource caps                              | DB limit tests; ingress spoofing/load testing required                 |
| Forged/replayed payment            | Server retrieval, exact currency/amount/reference checks, row-locked idempotent settlement                       | Domain/DB tests; Maya sandbox/production verification pending          |
| Cleanup/payment race               | Current event lock and entitlement checks; deleted/out-of-retention events enter review                          | DB lifecycle tests; staging concurrency expansion required             |
| Duplicate/canceled email           | SKIP LOCKED leases, idempotency key, bounded retry window, pending cancellation                                  | Concurrent claim/cancel DB tests; actual provider delivery pending     |
| Administrative takeover            | Explicit UUID allowlist plus managed AAL2 in production                                                          | Implemented; administrator staging walkthrough pending                 |
| Restore revives deleted data       | Slug/account deletion ledgers and replay tool before reopening traffic                                           | Runbook/tooling; complete restore exercise pending                     |

## Explicit limits

- Shared guest links can be forwarded; a host with that link can inspect availability. “Hidden from host tools” does not mean absolute secrecy against a host acting as a guest.
- Anyone holding a private management link has its authority. Rotation revokes that link; loss without a retained browser session or configured recovery cannot be magically repaired.
- The IP bucket is only reliable when trusted infrastructure overwrites forwarding headers. Production edge configuration is mandatory.
- CSP allows inline styles for validated accent/layout coordinates; scripts require a nonce. Styling relaxation does not authorize raw HTML or dynamic script execution.
- Provider email idempotency has a bounded window. Uncertain old sends require manual review; the app does not blindly resend indefinitely.
- Filesystem permissions on backup exports are not encryption; use encrypted backup storage and restrict access to snapshots/keys independently.
- Financial retention and merchant refund handling need adopted policy before live payment activation. The app stores no PAN/CVV and performs no supplier orders.

## Release checks

Re-run source scans, database/HTTP/browser suites and provider scenarios against the exact release candidate. Review all auth/token/payment/deletion changes. Verify TLS, secrets, redirect URLs, storage, logs, scheduler, backup restore, privacy/support contact and physical mobile browsers in staging. No unresolved confirmed or credible suspected Critical/High finding may ship. Record lower-severity risk ownership and remediation dates; do not treat scanner success as security assurance.

## Standalone wishlist boundary

Public slugs and 256-bit editing credentials are separate. SQL stores only the SHA-256 editing hash; only the service role can read standalone tables or execute their RPCs. Public responses use an explicit field projection, exclude the editing hash, and carry no-store and no-referrer headers. The most recent creator link is remembered in a production Secure/HttpOnly/SameSite=Lax `__Host-` cookie. A leaked anonymous editing link grants full list authority, including deletion. Optional Google sign-in can permanently link that list to a verified account; subsequent editing requires its owner. A public link cannot claim ownership or recover a lost anonymous editing link.

Editing actions verify the account or anonymous capability on the server, then transactional SQL locks the list, checks lifecycle and revision, and enforces the 10-item anonymous or 20-item account quota. Linking increments the revision. Deletion now includes the revision obtained during authorization, so a request authorized before a completed claim cannot delete the newly linked list. Apply `202612080001_wishlist_delete_revision.sql` with the matching app build; the old deletion signature is removed.

Photos use decoded-pixel and input-size limits, metadata stripping, a 512 KiB encoded cap and private storage. The Next.js image optimizer accepts only bundled artwork under `/artwork`, `/brand`, `/hero` and `/samples`, with no query strings. Uploaded images and payment QRs must use their visibility-checked, no-store endpoints directly. This prevents the optimizer from retaining a publicly accessible copy after moderation, deletion or expiry. HTTPS product URLs are length-bounded and reject embedded credentials; the server does not fetch or scrape them. Reports enter the existing administrator queue and do not automatically block content.

Google sign-in uses Supabase PKCE and a ten-minute encrypted HttpOnly/Secure/SameSite=Lax attempt cookie binding the exact flow ID and pending wishlist. The callback consumes the cookie, accepts only fixed internal destinations, and uses the configured canonical origin. Canceling the local flow or signing out clears the attempt. Google starts use database-backed IP throttling. The public URL never carries the editing credential. Password login, signup, reset and change also use shared database-backed IP limits and bounded server-side input validation. Supabase Auth limits remain a separate protection; the application does not replace provider throttles or the trusted ingress requirements.

No reservation/purchase endpoints accept these standalone item IDs. Expired, deleted and moderated lists lose public and editor access; their image/QR endpoints recheck visibility. Scheduled cleanup removes expired content and retries orphaned storage deletion. Backup recovery replays wishlist tombstones before restoring media. Edge rate limiting, trusted-forwarding configuration, abuse response, log redaction of `/wishlists/edit/*`, and staging load/security review remain launch requirements.

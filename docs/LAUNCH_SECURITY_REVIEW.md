# Launch security review, 11 December 2026

This is a scoped implementation review, not certification or a claim of zero vulnerabilities. Invitation and Premium features remain disabled for launch.

## Authentication and authorization

Google remains the only application sign-in provider. Local browser checks deny replay after global session revocation and account deletion. Existing database tests exercise cross-owner access, anonymous versus account limits, concurrent mutations, publication and expiry. Server actions and RPC authorization remain authoritative. A public wishlist ID alone cannot open its editor. New private editing secrets use fragments and HttpOnly cookies; legacy secret-bearing paths remain supported and may exist in access logs.

## Resource abuse and uploads

Local checks cover invalid image formats, corrupt images, excessive decoded pixels, metadata removal and lossless payment QR processing. Product fetch checks enforce retailer allowlists, public DNS addresses, pinned connections, redirect validation and compressed/decompressed response limits. Expensive fetch, image encoding and social rendering now have process concurrency caps. Existing shared rate limits were verified against forged forwarding headers on Railway in the prior deployment. Distributed clients can still consume free creation quotas and infrastructure resources; per-IP controls do not establish one-person identity or a hard spending limit.

## Infrastructure and recovery

GitHub vulnerability alerts and automated security fixes are enabled and verified. Secret scanning and push protection were already enabled. CI uses a read-only token and no persisted checkout credentials. Main now requires both feature-mode checks with an up-to-date branch, including for administrators, and rejects force pushes and deletion. GitHub failure-notification emails for the controlled health-alert test were observed in the configured inbox, resolving the earlier delivery uncertainty.

The earlier encrypted database and media restore drill succeeded in isolation; local R2 integration again verifies exact-byte recovery and authorization. Recovery material must be copied to an operator-controlled password vault/offline backup. Never store the decryption key only alongside the encrypted archives.

## Operator actions still required

- Enroll MFA for GitHub, Supabase, Cloudflare and Railway. Their account security pages showed no configured second factor during this review. Keep recovery codes in a separate secure location.
- Sign back in to Spaceship so registrar MFA, domain transfer lock, renewal and DNSSEC can be checked. The registrar session had expired.
- Choose the production hosting plan and spending/usage thresholds. Railway still displayed trial limits. No paid plan has been purchased.
- Confirm custody of recovery keys and an accountable incident contact. A successful automated backup is not a replacement for an accessible recovery key.
- Complete independent security review and physical-device acceptance before claiming formal launch approval. Google branding verification is separately outstanding.

## Verification boundaries

Disposable local tests may provision users directly through the Auth Admin API; production has no test-login route. Browser emulation is not a physical-device test. Legacy editing links are not revoked by the fragment migration. No compromise was established and working production keys were not rotated merely to create an audit checkbox. Main branch protection was enabled and verified. Exact deployment/CI evidence must be recorded after completion, not assumed from local test results.

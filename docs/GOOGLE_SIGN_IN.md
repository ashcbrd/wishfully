# Google sign-in

Google is the only account sign-in and signup method. Anonymous wishlist creation and browsing remain available. Email/password forms, actions, recovery and the legacy callback are removed. The production Supabase Email provider is disabled.

## Provider setup

1. In Google Cloud, configure the consent screen and a **Web application** OAuth client. Use only the basic OpenID, email and profile scopes. Supply real app, support, homepage and privacy details.
2. Add your Supabase project's `/auth/v1/callback` URL as Google's authorized redirect URI. For local Supabase, use `http://127.0.0.1:54321/auth/v1/callback`.
3. Enable Google in Supabase Auth and enter the Google client ID and secret there. Disable the Email provider and leave magic links/email OTP disabled. Keep signup enabled so new Google users can create accounts. Do not add the Google secret to browser code or a `NEXT_PUBLIC_` variable.
4. Set Supabase's Site URL to your canonical app origin. Add the exact app URL ending in `/auth/google/callback` to Supabase's redirect allowlist. The obsolete `/auth/callback` and `/auth/reset` routes now return 404. Avoid production wildcard redirects.
5. In the app, configure `APP_ORIGIN`, the existing Supabase variables, a persistent `DATA_ENCRYPTION_KEY` containing 32 random bytes in Base64, and `ENABLE_GOOGLE_AUTH=true`. Restart/redeploy. Production requires HTTPS.

These are two different callbacks: **Google → Supabase `/auth/v1/callback` → Wishfully `/auth/google/callback`**. See [Supabase's Google provider documentation](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).

For the local CLI, the checked-in `[auth.external.google]` section stays disabled by default. Copy `supabase/.env.example` to `supabase/.env.local`, set the client ID/secret and `SUPABASE_AUTH_EXTERNAL_GOOGLE_ENABLED=true`, and protect that file with owner-only permissions. Supabase CLI 2.75.0 loads this private file and applies the environment override before parsing the provider configuration. The private file is ignored by Git and is separate from the Next.js app environment. Restart Supabase with `supabase stop` followed by the documented `supabase start` command, without resetting data. Set `ENABLE_GOOGLE_AUTH=true` separately in the app's `.env.local`.

The local app's exact Google callback is already allowlisted in `supabase/config.toml`. For other environments, use their actual callback URLs and separate provider credentials. Do not copy the local callback into production.

Keep `ENABLE_GOOGLE_AUTH=false` until provider setup is complete. The disabled button offers anonymous wishlist creation instead of sending people into a broken provider flow. This app flag does not enable Google's provider in Supabase automatically.

## Behavior and existing accounts

The server creates a PKCE attempt. A short-lived encrypted cookie binds its SDK flow ID and the chosen private editing credential. Neither credential is placed in the OAuth URL. Configure ingress logs to redact OAuth callback query strings and private editing URLs. The callback consumes the attempt, exchanges the code, validates account access and then claims that specific wishlist. Existing database rules enforce ownership and preserve gift IDs, photos, public link, QR, color and original expiry.

Canceled or expired attempts keep the pending list available for retry or continuing without an account. A second attempt in the same browser replaces the first. Different tabs cannot silently substitute a different pending wishlist. Signing out or choosing to continue without an account invalidates the attempt.

For an existing account, select Google with the same verified email. Confirm identity linking behavior in the deployed Supabase project. Do not implement custom email-based account merging. A different Google account does not gain access to another owner's lists. There is no password fallback. Existing sessions and account data are not deleted by disabling the Email provider.

Google account access does not use application-generated email codes or password-recovery emails. Supabase Auth verifies the Google identity. Local disposable browser tests provision sessions directly through the local SDK; they do not add a test-auth route or a password form to the application. Successful Google provider exchange is tested separately from these account-session fixtures.

## Required hosted acceptance checks

- First-time Google signup and returning Google login on the real HTTPS domain.
- Link an anonymous wishlist; verify gifts, uploaded photo/QR, public URL and expiry are unchanged. Sign out and recover the list from another browser.
- Existing password user with the same verified Google email, a different account, blocked/deletion-pending accounts and account export/deletion.
- Provider consent denial, expired attempts, competing tabs and retry after cancellation. Confirm safe return messages and no private tokens in URLs or logs.
- Desktop, iOS Safari and Android Chrome. Test pages opened from Facebook/Instagram in-app browsers and their external-browser handoff; do not assume embedded browsers support Google authentication.

Local tests exercise the application boundary and local Supabase ownership. They do not establish live Google provider delivery or production identity linking.

## Button asset

The full-width button uses the unmodified [official Google G asset](https://developers.google.com/static/identity/images/g-logo.png), with preserved proportions, and locally hosted Google Sans Medium. The font's OFL license is in `src/app/fonts/OFL.txt`; the Latin WOFF2 comes from Google's Fonts CSS service. The centered label, white surface and outlined pill follow [Google's branding guidance](https://developers.google.com/identity/branding-guidelines). Only the Google button uses this typeface; the rest of Wishfully keeps its existing rounded typography. The image is decorative because the label supplies the accessible button name, and the app's keyboard focus treatment is retained.

## Local activation verified, 8 December 2026

Created the dedicated [Wishfully Google Cloud project](https://console.cloud.google.com/auth/clients?project=wishfully-517018) and the Web application client named **Wishfully Local Development**. Google received the exact `http://127.0.0.1:54321/auth/v1/callback` URI. The consent configuration is External / Testing with one owner test account and only the basic email, profile and OpenID scopes declared. No production publication or billing activation occurred.

Credentials are stored only in the ignored `supabase/.env.local` with mode 0600. The matching downloaded credentials JSON was removed after verifying this private copy. The application environment enables Google sign-in, and the local Auth settings endpoint confirms Google is enabled with signup available. Supabase was restarted from its existing data volumes, without a reset.

A real Chrome sign-in completed Google account selection and consent, returned through Supabase and Wishfully's PKCE callback, and opened `/wishlists/mine`. The new account has the Google identity and access to the free-account dashboard. The first-time local flow is now verified; hosted production settings, other users, returning-user live checks and physical/in-app mobile browsers remain separate acceptance checks. This supersedes the earlier statement that no Google credentials were supplied.

## Live activation verified, 9 December 2026

Initial live activation used `https://wishfully-web-production.up.railway.app` as Supabase's Site URL, with that origin followed by `/auth/google/callback` and `/auth/callback` allowlisted without wildcards. The custom-domain migration below supersedes those app URLs. The Google provider callback remains `https://xippfqswsrnwqmyaxfiz.supabase.co/auth/v1/callback`.

Google Cloud project **Wishfully Production** uses ID `green-reporter-392023`. With the user's approval, the previously unused default project was renamed and reused because the account's project quota blocked creation. No other projects were deleted and no quota request was submitted. Project `wishfully-517018` and its local-development OAuth client remain separate and unchanged, following Google's [production-readiness policy](https://developers.google.com/identity/protocols/oauth2/production-readiness/policy-compliance#separate-projects).

The production Web application client is **Wishfully Production Web**. Its only authorized JavaScript origin is `https://wishfully-web-production.up.railway.app`; its only Google redirect URI is the exact hosted Supabase callback above. The consent audience is **External / In production**, with only `openid`, `https://www.googleapis.com/auth/userinfo.email` and `https://www.googleapis.com/auth/userinfo.profile`. There are no sensitive or restricted scopes. The user approved Google's User Data Policy, credential creation, provider connection and the live account test. No billing or paid Google service was activated.

The generated client ID/secret were saved directly to hosted Supabase's Google provider. No downloaded credential file or application-source copy was created. Google is enabled; nonce checks remain enabled, users without an email are not allowed, and signup remains enabled. Both Railway and the ignored mode-0600 `.env.production.setup` now have `ENABLE_GOOGLE_AUTH=true`. Railway deployment `fe190e21-5666-433e-ae76-1a0cbbc4d41b` successfully redeployed the existing application image with that runtime flag.

Chrome verified first-time Google signup using the explicitly authorized owner account, return through Supabase and the app callback to `/wishlists/mine`, sign-out, returning-user login without repeated consent, and session persistence after reload. The hosted Auth settings endpoint independently confirms Google enabled and signup allowed. These results do not cover anonymous wishlist claiming, another person's Google account, existing-password identity linking, cancellation/expired attempts, competing tabs or physical/in-app mobile browsers; those hosted acceptance checks remain open.

The branding configuration links the live homepage and `/privacy`. Google currently displays the Supabase project hostname on its account/consent screens. Logo/name verification is not completed. Before launch, finish operator/privacy contact details, recovery email and the remaining acceptance/operations checks. When moving domains, update the Google origin, branding links, Supabase Site URL and exact app callbacks, plus both Railway service origins together, then repeat live sign-in tests.

## Custom domain verified, 9 December 2026

The registered `https://wishfully.me` domain is now the canonical application origin. Supabase's Site URL is that origin and its allowlist contains only `https://wishfully.me/auth/google/callback` and `https://wishfully.me/auth/callback`. Both preview-host callbacks were removed after successful custom-domain login. The existing Google client uses `https://wishfully.me` as its only JavaScript origin; its Supabase callback and credentials are unchanged. Branding uses `https://wishfully.me`, `https://wishfully.me/privacy` and the authorized domains `wishfully.me` and `xippfqswsrnwqmyaxfiz.supabase.co`.

Both Railway services use the new `APP_ORIGIN`. The web service redirects safe navigation from its former hostname before starting authentication; old-host writes receive 421 with a reload instruction. This prevents a new-domain callback from losing the host-only PKCE attempt cookie created on the old hostname. Existing preview sessions are not copied across domains.

Chrome verified Google account selection with the previously authorized owner account, return to `https://wishfully.me/wishlists/mine` and session persistence after reload. Google still shows the Supabase hostname, and branding verification remains separate. No credentials, scopes, paid plans or database schemas changed. The remaining hosted acceptance cases above still apply.

## Profile navigation and branding verification, 10 December 2026

The homepage and application header now show the signed-in account's first name and Google profile photo. The custom account menu contains My wishlists, Account settings and Sign out. The server projects only bounded display fields from the verified user; it does not expose raw session or email details to this component. Profile values never authorize access. Avatar URLs are restricted to exact approved HTTPS Google image hosts and served through the existing image optimizer. Invalid or failed photos fall back to the first initial.

The user approved publishing Asther Louie Cabardo as operator and astherlouie.cabardo@gmail.com as privacy contact. Those production values are active, and the public privacy policy now explains Google data access, purpose, storage, sharing, retention and user controls. The homepage includes its configured Google verification meta tag. Search Console confirmed ownership of the URL-prefix property `https://wishfully.me/`. Keep that tag deployed to preserve verification.

Google Cloud's branding check remains unverified. Its initial automated result could not confirm ownership, homepage access/purpose and policy content. Independent live requests returned HTTP 200 without sign-in for the homepage and privacy page, including a Googlebot user agent, and confirmed the purpose, privacy link and published contact. After the successful ownership verification, Google's UI instructs waiting 24 hours before retrying its branding check. Do not describe the consent-screen name as fixed until Google approves the brand and the live chooser displays it. Basic sign-in works while branding is pending. No custom Supabase domain or paid plan was enabled, and no credentials, redirect allowlists or scopes changed in this increment.

Evidence: `../../wishfully-profile-release/google-ownership-verified.jpg` and `../../wishfully-profile-release/public-page-checks.json`. This is provider configuration evidence, not a legal review of the policy or completion of the remaining hosted/physical-device acceptance cases.

## Google-only account access, 11 December 2026

Disabled the production Email provider in Supabase; the provider list confirmed Email DISABLED and Google ENABLED. No credentials, scopes, existing users or sessions were deleted. Anonymous wishlist creation uses the existing private editing capability, not anonymous Supabase sign-in. The legacy callback remains in the historical allowlist but has no application route and returns 404. Brand verification remains pending separately.

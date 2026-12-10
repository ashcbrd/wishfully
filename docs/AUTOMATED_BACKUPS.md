# Automated backups and alerts

## Production configuration

- `Daily encrypted backup` runs from `main` at 02:17 Asia/Manila daily (18:17 UTC). GitHub can delay scheduled runs. A manual run is also available.
- PostgreSQL uses the dedicated `wishfully_backup` login with `pg_read_all_data`, `BYPASSRLS`, eight connections maximum, a 15-minute statement timeout and read-only transactions by default. It has no table-write or administrator grants. The session pooler uses certificate and hostname verification with Supabase's published CA.
- The runner exports one repeatable-read snapshot. `pg_dump`, media references and deletion ledgers use that same snapshot. Concurrent deletion of an object causes a complete retry or failure, never a successful incomplete backup. Ordinary app traffic continues.
- The scheduled runner uses PostgreSQL 17.12 tools and rejects a mismatched major or an older patch than the source database. Update the pinned image after a Supabase database upgrade if the check fails. The live restore drill found that older client tools can export internal `pg_attver` options from a recently patched server; these options fail on older restore targets. Use the matched tools and a compatible target instead of editing out failed SQL or ignoring restore errors.
- The archive includes the application schemas (`public`, `auth`, `storage`, `extensions`, `supabase_migrations`), `pgcrypto`, all ready gift/payment media, deletion ledgers and SHA-256 manifests. This is an application recovery archive, not an entire managed Supabase platform or provider-settings backup.
- `age` X25519 encryption happens before upload. GitHub stores only the public encryption recipient. The private decryption identity and application data-encryption key are retained separately by the operator. Backups are never committed or uploaded as GitHub run artifacts.
- Encrypted archives are stored in private R2 bucket `wishfully-backups`, separate from `wishfully-media`. `snapshots/` expires after 14 days through an R2 lifecycle rule. Expiration processing can take longer than exactly 14 days. The small `latest.json` health marker contains no application data.
- The independent `wishfully-backups` Worker can read source media and append backup chunks; its API cannot write/delete source media or delete/overwrite completed snapshots. A separate monitor token cannot download backups or media. Cloudflare account administrators can still delete the bucket; this is not immutable off-provider disaster storage.
- Each encrypted chunk is checksummed on upload and downloaded again to verify storage. A completion manifest is written only after every chunk is verified. The archive limit is 800 MiB (40 chunks); larger archives fail visibly instead of being truncated. Review capacity before reaching this limit.

## Alerts

`Production health alerts` runs at minutes 7, 22, 37 and 52. It checks the homepage, authenticated database/maintenance health, failed/overdue email jobs, source-media bucket access and a backup no older than 32 hours with all encrypted chunks present. The backup job itself fails immediately on capture, encryption, upload or verification errors. GitHub Actions failure email notifications use the operator's existing GitHub notification email. The repository is watched and Actions email notifications are set to failed workflows only; repository watching can also notify about other repository activity. Both workflows run using environments limited to `main`; pull requests cannot use these environment secrets.

The monitor and backup runner operate outside Railway, so Railway outages do not prevent the checks from running. GitHub scheduler or email-delivery outages can delay alerts; these checks are not a guaranteed 15-minute SLA. GitHub can disable scheduled workflows in public repositories after 60 days without repository activity. Review the Actions page regularly and re-enable schedules if disabled. A future independent heartbeat service would cover GitHub scheduler failure.

To test notification delivery, manually run `Production health alerts` with `test_alert=true`. This deliberately fails only the workflow; it does not change production. Then run with `test_alert=false` to verify normal operation. Confirm receipt in the mailbox, including Spam, rather than assuming a failed run proves delivery.

## Recovery

1. Preserve the operator's `backup-identity.txt` and `recovery.env` in an encrypted password manager or offline vault, separate from Cloudflare and GitHub. They are not in this repository. `recovery.env` contains the private backup retrieval token and application data-encryption key. Losing the age identity makes the archives unreadable.
2. On a trusted machine with Node 24, dependencies and age installed, use the backup ID from its successful Actions log:

   ```sh
   node --env-file=/private/recovery.env scripts/download-backup.mjs BACKUP_ID /private/new-download
   age -d -i /private/backup-identity.txt -o /private/new-download/snapshot.tar.gz /private/new-download/snapshot.tar.gz.age
   mkdir -m 700 /private/new-download/snapshot
   tar -xzf /private/new-download/snapshot.tar.gz -C /private/new-download/snapshot
   node scripts/verify-backup.mjs /private/new-download/snapshot
   ```

3. Restore into an isolated, compatible Supabase environment with outbound jobs disabled. Follow the managed-provider restore procedure in [operations](OPERATIONS.md); do not overwrite live platform schemas indiscriminately. Verify roles, grants, encryption key, auth provider settings and schema versions. No scheduled job automatically restores production.
4. Obtain the newest snapshot independently of the older recovery point. Reconcile its deletion ledger and `free_wishlist_links` claimed names before reopening traffic, so deleted content and retired public slugs are not resurrected. Replay deletion records before restoring media using the existing restore helpers.
5. Verify account access, drafts/publication boundaries, media bytes, sample image/QR downloads and maintenance. Repoint the application only after acceptance. Delete plaintext recovery files and disposable restored databases when finished.

Daily recovery points imply up to approximately 24 hours of lost changes, longer if backups fail or GitHub delays execution. Recovery time depends on data size and operator availability; no RTO is guaranteed. Keep provider billing and access recovery current. Retained media copies consume R2 storage and backup database exports consume provider transfer allowances.

## Credential provisioning and rotation

Create the database login with a generated secret using a trusted administrative connection, then grant `pg_read_all_data` and `BYPASSRLS`. Configure `default_transaction_read_only=on`, `statement_timeout='15min'`, and `CONNECTION LIMIT 8`. Do not grant `postgres`, service-role membership, write privileges or provider administration. Rotate the password in the `production-backup` GitHub environment and verify a new backup.

The `production-backup` environment holds `BACKUP_DATABASE_PASSWORD` and `BACKUP_TOKEN`, plus public variable `BACKUP_AGE_RECIPIENT`. `production-monitor` holds `CRON_SECRET` and `BACKUP_MONITOR_TOKEN`. The Worker receives `BACKUP_TOKEN` and `MONITOR_TOKEN` through Wrangler secrets. Neither Worker nor app holds the decryption identity. Keep deployments restricted to the trusted production branch. Rotating the age identity requires retaining old identities until their archives expire.

The Supabase CA certificate was obtained from the production Dashboard's Database Settings link: `https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt`. It is public trust material, not a client credential. Refresh it from Supabase if their CA rotates; do not disable certificate verification to bypass a connection failure.

## Verification evidence

11 December 2026: dedicated database read access and verified TLS succeeded, and an attempted table update was denied. The private R2 bucket, 14-day lifecycle rule, Worker and main-only GitHub environments are configured.

- [GitHub backup run 48668487079](https://github.com/ashcbrd/wishfully/actions/runs/48668487079) captured, encrypted and verified a database, deletion ledger and synthetic image. The downloaded archive decrypted and passed manifest verification. Its database restored cleanly into an isolated local Supabase database, where the complete database regression suite passed.
- The synthetic image was removed from R2, restored from that archive and downloaded again with an identical SHA-256 checksum. The temporary unpublished wishlist and its image were then deleted without changing other users' content. The backup Worker deployment is `fe4b6a68-8b9a-4043-85df-3b7a3213780a`.
- [Normal health run 48668825712](https://github.com/ashcbrd/wishfully/actions/runs/48668825712) passed. The two intentional test-alert runs failed as designed without changing production. The first email was not received; repository watching was then enabled before the second test. Mailbox delivery remains unconfirmed and must not be inferred from the failed job alone.
- Seven backup/monitor tests pass. Disposable local R2 integration covers denied unauthenticated/monitor reads, invalid checksums, immutable parts, incomplete completion rejection, source-media read-only access, missing backup chunks and stale backup detection. Source checks and the production build passed with 227 application unit tests.

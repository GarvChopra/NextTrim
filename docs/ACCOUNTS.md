# Account review

This build is for local evaluation. Guest previews stay open. Export requires a verified account. Manual UPI checkout and administrator verification are implemented but payment collection is disabled by default pending merchant verification and deployment readiness. The Creator purchase is ₹199 for 60 export credits. No live payment has been generated or verified in local tests. See [manual UPI](MANUAL-UPI.md) and [Render deployment blockers](RENDER.md).

## Run and verify

Use Node 24, npm ci --ignore-scripts and the FFmpeg prerequisites in the README. Use npm run build to stage a clean review package under build. Use npm start to run the working tree. The Windows launcher needs dependencies installed first.

For isolated local verification, set NEXTTRIM_LOCAL_MAIL=1 on loopback only. Test email links go into the private data directory under mail. Treat these files as credentials. Never publish them. Remove expired messages after testing. Real delivery requires SMTP_URL and SMTP_FROM. Never use the local outbox on shared systems.

Optional Google authentication is enabled by GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET together. The provider callback path is /api/auth/callback/google on NEXTTRIM_ORIGIN. No Google or mail service was connected during QA.

## Persistence

Better Auth manages users, sessions, account identities and verification. Single-process Node SQLite stores profiles, time-limited memberships, exports, release events and reasoned administrator adjustments. One outstanding reservation per user and one result per user/request are enforced with unique indexes. Successful output requires FFprobe verification. Interrupted reservations expire after 16 minutes. Cached server downloads expire after 20 minutes. Signed-in projects remain in browser IndexedDB, encrypted with a per-account key. Guest drafts are shared within the browser. The current guest edit becomes a separate project after login.

NEXTTRIM_DATA_DIR defaults locally to .nexttrim under the working directory. Use a private persistent volume outside served content. Production requires an explicit directory, HTTPS NEXTTRIM_ORIGIN, BETTER_AUTH_SECRET and SMTP. A configured path alone cannot guarantee durability. Do not deploy to ephemeral storage. The secret also derives project keys and pseudonymous usage fingerprints. Losing it makes signed-in drafts unreadable. Preserve it separately with restricted access. After deletion a fingerprint retains the number of completed lifetime exports. Audit records and backup retention require privacy review.

Stop the application before npm run migrate. It backs up existing SQLite data and checks snapshot integrity before applying the schema. First startup also initializes missing tables. Copy verified backups off the host securely. Roll back offline with the matching code and secret, restoring the snapshot to a clean directory without stale WAL files. Recheck sessions, credit counts and project access before reopening. A full restore drill is outstanding.

## Limits and review gates

Free accounts receive 10 exports, and NEXTTRIM_CLEAN_EXPORTS defaults to 2. NEXTTRIM_MAX_SECONDS, NEXTTRIM_MAX_MB, NEXTTRIM_MAX_JOBS and NEXTTRIM_MAX_QUEUE default to 600, 150, 1 and 8. Set NEXTTRIM_MAX_SECONDS=600 to allow exports up to ten minutes on a service previously configured for 30 seconds. NEXTTRIM_ADMIN_EMAIL identifies the verified administrator. Keep it unset in public review builds. Monitor queue depth, release count and available disk. The admin panel includes account and render operations and payment verification.

The encoder checks dimensions and applies watermarks. Browser JPEG uploads do not establish which scene controls produced the pixels. Premium creative style enforcement is incomplete. Single-host SQLite, process-local rate limits, email aliases, key rotation, account deletion retention and shared-browser privacy require review before production. Policy text is draft only. External email delivery, Google OAuth, Docker, production storage and live behavior remain unverified.

Use Chrome and Playwright for tests/accounts.cjs, tests/account-review.cjs, tests/delivery.test.cjs, tests/recovery.test.cjs and tests/studio-flow.test.cjs. Run node --test tests/queue.test.mjs tests/providers.test.mjs separately. Tests use isolated account data and local email. The ten-output watermark test uses one-second synthetic frames and real FFmpeg. Studio flow uses real 15-second browser downloads. Older anonymous export benchmarks are not valid for this build.

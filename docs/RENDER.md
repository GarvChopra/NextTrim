# Render with Supabase Postgres

Use the existing NextTrim web service. Select npm ci --omit=dev --ignore-scripts for the native build and node server.mjs for startup. The Dockerfile also includes FFmpeg and FFprobe. Use Node 24 or later.

In Supabase, open Connect → Session pooler. Copy the PostgreSQL URI on port 5432 and substitute the percent-encoded database password. In Render → Environment, store this as SUPABASE_DB_URL. Use a URI without query parameters. TLS certificate validation is mandatory for remote connections. Supabase database hosts use the bundled public Supabase Root 2021 CA from https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt alongside the standard trust roots. If your endpoint needs a different trust chain, upload its CA as a Render secret file and set SUPABASE_CA_FILE to that file path. Keep the URI server-side. Never put it in the client bundle or a commit.

The server uses Better Auth with the private nexttrim schema. The initial hosted migration created the tables with RLS. Use the schema owner for bootstrap. Leave nexttrim outside the Data API exposed schemas. The database stores users, sessions, quotas, payments, screenshot bytes and grants. Temporary MP4s may expire on restart. Browser projects stay on their original device. With Supabase configured, leave NEXTTRIM_STORAGE_MOUNT and NEXTTRIM_DATA_DIR unset on Render.

Set the auth secret, HTTPS origin and SMTP variables below together with the database URL. Missing settings on Render keep the service in guest preview mode. Confirm /health reports previewOnly=false. Verify mail and sign in, then recheck the same account and export balance after a restart. Keep all payment switches at zero until merchant and persistence checks pass.

## Environment

Set these on the Render service under Environment; do not put secrets in Git. For now choose Save only, not a deploy option.

| Variable | Value or instruction |
| --- | --- |
| `NODE_ENV` | `production` |
| `NEXTTRIM_ORIGIN` | Canonical HTTPS origin, for example `https://nexttrim.in`; configure and verify the domain first. |
| SUPABASE_DB_URL | Private session pooler URI as described above. |
| NEXTTRIM_PERSISTENCE_VERIFIED | 0 until a successful persistence check. |
| `BETTER_AUTH_SECRET` | Long random secret of at least 32 characters. Store securely and keep it unchanged across deployments. It also derives project keys and usage fingerprints. |
| `SMTP_URL` | Credential-bearing URL for a working mail provider; keep secret. Free Render web services block ports 25, 465 and 587; confirm a supported alternative with the provider. |
| `SMTP_FROM` | Verified sender address accepted by the provider. |
| `NEXTTRIM_ADMIN_EMAIL` | Exact email of the separately controlled, verified administrator account. |
| `NEXTTRIM_UPI_LIVE` | `0` until all verification and launch checks are complete. |
| `NEXTTRIM_MERCHANT_VERIFIED` | `0` until merchant and KYC verification is independently confirmed. |
| `NEXTTRIM_UPI_QR_FILE` | When preparing for verified checkout, absolute path to the secret file holding the supplied PNG as base64, for example `/etc/secrets/merchant-upi.base64`. Do not put the QR in Git or the image. |

Render supplies `PORT` and `RENDER_EXTERNAL_HOSTNAME`. Optional Google sign-in requires both `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` plus a configured callback; do not enable without testing it. Optional AI settings are in `docs/AI.md`. Do not enable `NEXTTRIM_LOCAL_MAIL` in production. Render's [environment documentation](https://render.com/docs/configure-environment-variables) describes variables and secret files.

To prepare the supplied PNG as a Render secret file, use PowerShell on the machine holding it: `[Convert]::ToBase64String([IO.File]::ReadAllBytes('<private-qr-png-path>')) | Set-Clipboard`. Under Environment → Secret Files create `merchant-upi.base64` and paste the clipboard contents. Do not paste it into Git, logs, chat or a public file. The full image contains the owner's displayed name, UPI ID and bank information; review that disclosure.

## Administration and review

Register and verify the email configured in `NEXTTRIM_ADMIN_EMAIL`, then sign in through the canonical HTTPS origin. Open Account → Administration → Payment verification. Use a strong unique password and secure the mailbox; this app has no built-in admin MFA. The admin cannot approve their own payment. Independently check the bank or UPI statement, payee, ₹199 amount and exact reference before deciding; screenshots and UTR submissions are unverified customer claims. Choose Approve or Reject and enter a reason visible to the buyer. Approval grants 60 credits once. Buyers see the result in Account → Payment history; no payment decision email is sent. Support: garvchopra0810@gmail.com.

## Migration and validation

For SQLite only, stop the application before `npm run migrate` against production data. The script creates an integrity-checked SQLite backup before schema changes. Protect backups outside the public tree, secure them separately, and test restoring them with the same auth secret and matching code before reopening. A mount check alone is not a restore drill. Do not delete WAL files while the database is in use.

For PostgreSQL, npm run migrate initializes the schema and Better Auth tables. Existing SQLite rows require a separate data transfer. Back up the hosted database before changing it.

The local clean npm build, production-mode startup smoke check, legacy-schema migration and repeat migration succeeded. Docker image execution, real SMTP, a Render mount, external backup/restore, live UPI settlement, merchant verification and deployment remain unverified.

Keep NEXTTRIM_PERSISTENCE_VERIFIED=0 until a redeploy and restore drill confirms that accounts, evidence and credit balances survive. Production checkout requires that flag as well as the merchant and live switches.

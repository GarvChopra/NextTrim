# Render deployment: blocked pending durable storage

Do not deploy until storage, merchant verification, privacy review and deployment approval are resolved. NextTrim uses SQLite for Better Auth users, sessions, UTRs, screenshots, review decisions and export credits. A free Render web service has an ephemeral filesystem and cannot attach a persistent disk; files can disappear on restart, redeploy or spin-down. Free Render Postgres expires after 30 days and this application does not support Postgres. No paid service has been created. See [Render free limitations](https://render.com/docs/free) and [persistent disks](https://render.com/docs/disks).

With NEXTTRIM_DATA_DIR unset on Render, the server starts in guest preview mode. The health endpoint reports previewOnly=true. Account, payment and export routes return HTTP 503. Use npm ci --omit=dev --ignore-scripts as the native build command and node server.mjs as the start command. For full account access the build requires `NEXTTRIM_DATA_DIR` inside `NEXTTRIM_STORAGE_MOUNT`, and requires that mount to be an actual Linux mount point that is not tmpfs, ramfs or overlay. This catches ordinary ephemeral setups; it does not establish durability, backups, capacity or billing status. Verify those independently in the Render dashboard. No Render account was connected for this review. A no-cost durable service would require selecting an appropriate external database/storage provider, adapting and testing this SQLite-specific application and reviewing the provider's terms, retention, backup and limits. No such solution has been implemented.

## Environment

Set these on the Render service under Environment; do not put secrets in Git. For now choose Save only, not a deploy option.

| Variable | Value or instruction |
| --- | --- |
| `NODE_ENV` | `production` |
| `NEXTTRIM_ORIGIN` | Canonical HTTPS origin, for example `https://nexttrim.in`; configure and verify the domain first. |
| `NEXTTRIM_STORAGE_MOUNT` | Independently verified persistent disk mount point, for example `/var/data`. |
| `NEXTTRIM_DATA_DIR` | Private directory inside the mount, for example `/var/data/nexttrim`. The service user must be able to write there. |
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

Stop the application before `npm run migrate` against production data. The script creates an integrity-checked SQLite backup before schema changes. Protect backups outside the public tree, secure them separately, and test restoring them with the same auth secret and matching code before reopening. A mount check alone is not a restore drill. Do not delete WAL files while the database is in use.

The local clean npm build, production-mode startup smoke check, legacy-schema migration and repeat migration succeeded. Docker image execution, real SMTP, a Render mount, external backup/restore, live UPI settlement, merchant verification and deployment remain unverified.

Keep NEXTTRIM_PERSISTENCE_VERIFIED=0 until a redeploy and restore drill confirms that accounts, evidence and credit balances survive. Production checkout requires that flag as well as the merchant and live switches.

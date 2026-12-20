# Razorpay checkout configuration

Creator is a one-time ₹199 purchase granting 60 exports. Free accounts retain 10 exports. Existing users, manual payment history, private evidence and credits are retained. New manual submissions and approvals are removed.

## Backend environment

Set these on the server, never in browser source or Git.

```env
RAZORPAY_MODE=test
RAZORPAY_KEY_ID=rzp_test_REPLACE
RAZORPAY_KEY_SECRET=REPLACE
RAZORPAY_WEBHOOK_SECRET=REPLACE_WITH_INDEPENDENT_WEBHOOK_SECRET
NEXTTRIM_PAYMENTS_LIVE=0
```

Standard Checkout necessarily receives the public Key ID from the order endpoint. The Key Secret and webhook secret stay exclusively on the backend.

Use a separate local test database and test accounts. Test checkout is blocked when NODE_ENV=production or RENDER_EXTERNAL_HOSTNAME is set, preventing simulated purchases from adding production credits. For local tests, set NEXTTRIM_DATA_DIR to an isolated directory and SUPABASE_DB_URL to an empty value. Do not point test runs at the production database.

## Webhooks

In the Razorpay dashboard for the selected mode, configure an HTTPS endpoint ending in `/webhooks/razorpay`. Production URL is `https://nexttrim.in/webhooks/razorpay`. Use an HTTPS tunnel to your isolated local server for Test Mode. Set its secret to RAZORPAY_WEBHOOK_SECRET. Subscribe to `payment.captured`, `order.paid` and `payment.failed`. Enable automatic capture in the Razorpay dashboard.

The server checks the signature against the raw body, fetches the payment from Razorpay, and checks the stored order, INR currency, ₹199 amount and captured status. Callback and webhook fulfilment share a transactional grant with unique order and payment constraints. Repeated delivery cannot add more credits. Late failure events cannot undo a confirmed purchase. Uncaptured payments remain pending. Closing checkout does not imply that a payment failed. Check payment history before retrying.

## Validation and activation

Local automated checks use a mocked provider and isolated SQLite. Run `node --test tests/razorpay.test.mjs tests/payments.test.mjs tests/migration.test.mjs`. These do not prove actual Razorpay Test Mode connectivity or delivery.

Before Live Mode, configure real Test Mode credentials locally and exercise successful, failed, cancelled and pending payments through Razorpay Checkout. Verify webhook delivery, duplicate event retries, exactly 60 added credits, cross-user isolation and post-restart balance persistence. Perform the migration against an isolated PostgreSQL database as well. Actual Test Mode and PostgreSQL integration tests remain pending until those environments are available.

After these checks, merchant activation, production database persistence verification and deployment approval, configure live keys and a separate live webhook secret. Set RAZORPAY_MODE=live, NEXTTRIM_PAYMENTS_LIVE=1, NEXTTRIM_MERCHANT_VERIFIED=1 and NEXTTRIM_PERSISTENCE_VERIFIED=1. Retire NEXTTRIM_UPI_LIVE and NEXTTRIM_UPI_QR_FILE. Keep historical records and private evidence in the database. No deployment or live activation is performed by this change.

Refund acknowledgement remains mandatory before order creation. The existing no-refund policy and statutory-rights exception are unchanged.

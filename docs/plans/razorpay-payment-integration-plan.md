# Razorpay Payment Integration Plan (`nextjs-frontend` + `nodejs-backend`)

**Goal:** Enable end-to-end Razorpay payments starting in **Test Mode** now, with clean environment isolation and schema/webhook hardening so switching to **Production (Live Mode)** later requires only credential/webhook configuration and zero code changes.

---

## 1. Current Codebase Audit (What Exists vs. Gaps Found)

Both repositories already contain foundational Razorpay scaffolding, but several critical bugs, missing handlers, and unwired UI pieces prevent a complete Test → Production flow today.

### `nodejs-backend` (Observed State)

- **Installed SDK & Provider Adapter:** `razorpay` (`^2.9.8`) is installed in `package.json`. `src/modules/billing/providers/razorpay/` implements client initialization, orders, subscriptions, refunds, HMAC signature verification, and webhook parsing.
- **Routes & Raw Body Capture:** `src/app.ts` captures `req.rawBody` for `/api/v1/billing/webhooks`, `/api/v1/plans/webhooks`, and `/api/v1/webhooks`. `src/modules/billing/billing.routes.ts` exposes `/checkout/order`, `/checkout/verify`, `/subscriptions`, `/subscriptions/verify`, `/subscriptions/cancel`, `/payments`, `/platform/payments`, `/platform/payments/:id/refund`, and `/webhooks/razorpay`.
- **Gaps & Bugs to Fix:**
  1. **`RAZORPAY_MODE` not enforced:** `.env.example` declares `RAZORPAY_MODE=test`, but `src/config/env.ts` does not parse `RAZORPAY_MODE` and `razorpay.client.ts` does not validate key prefixes (`rzp_test_` vs `rzp_live_`) or block `rzp_test_` keys in production live mode.
  2. **Test vs. Live Razorpay Plan ID Collision:** `Plan` (`src/db/schema/billing/plans.ts`) stores single `razorpayPlanIdMonthly` / `razorpayPlanIdYearly` columns. Caching a Test-mode `plan_xxx` ID breaks Production (`rzp_live_`) subscription creation later, and `updatePlan` in `billing-plans-entitlements.service.ts` does not invalidate cached Razorpay plan IDs when plan price or currency changes.
  3. **Refund DB Constraint Mismatch (Runtime Bug):** `issuePaymentRefund` in `billing-payments.service.ts` inserts `status: 'PENDING'`, while `Refund_status_check` in `src/db/schema/billing/refunds.ts` only permits `'INITIATED' | 'PROCESSING' | 'PROCESSED' | 'FAILED'`.
  4. **Full Refund Doesn't Cancel Recurring Subscription:** `issuePaymentRefund` downgrades the local subscription to `FREE`, but does not call `cancelRazorpaySubscription` when `sub.providerSubscriptionId` exists.
  5. **Recurring Subscription Lifecycle Gaps:**
     - `createTenantSubscriptionCheckout` inserts a `CREATED` payment row without `providerOrderId`/`providerPaymentId`, while `verifyTenantSubscriptionPayment` upserts by `providerPaymentId`—leaving an orphaned `CREATED` row that later turns `FAILED` (`EXPIRED`).
     - `verifyTenantSubscriptionPayment` lacks an idempotency guard against duplicate `Invoice` creation on retried verification calls.
     - `handleRazorpaySubscriptionActive` (called on `subscription.charged` renewals) updates dates/status, but does **not** record a renewal `Payment` row, generate a renewal `Invoice` (with GST breakdown), or log a `SubscriptionEvent`.
     - `handleRazorpaySubscriptionTransition` (`subscription.cancelled`, `subscription.completed`, `subscription.halted`) does not sync `tenants.plan` on downgrade or log `subscriptionEvents`.
  6. **Authorized-Only Payment Capture Risk:** `verifyTenantOrderPayment` accepts `rzpPayment.status === 'authorized'` without capturing it (`razorpay.payments.capture`), which can grant a plan for a payment that expires uncaptured after 5 days if auto-capture is off.
  7. **Gateway Config Status Endpoint:** No safe public/authenticated config endpoint tells the frontend whether Razorpay is active and running in `test` or `live` mode (without exposing secrets).

### `nextjs-frontend` (Observed State)

- **CSP Headers:** `src/proxy.ts` already whitelists `https://checkout.razorpay.com`, `https://api.razorpay.com`, and `https://lumberjack.razorpay.com` in `script-src`, `connect-src`, and `frame-src`.
- **Billing Feature:** `src/features/billing/` has `load-razorpay.ts`, `api.ts`, `queries.ts`, `schemas.ts`, `invoices-table.tsx`, and `payments-table.tsx`. `ChangePlanDialog` (`src/features/plans/components/change-plan-dialog.tsx`) wires one-time order checkout.
- **Gaps & Issues to Fix:**
  1. **`PaymentsTable` Is Never Rendered:** `src/app/(app)/w/[tenantSlug]/settings/billing/page.tsx` only renders `<TenantBillingCard />` and `<InvoicesTable />`, and gates on `TENANTS_UPDATE` instead of `BILLING_READ`.
  2. **Subscription Checkout & Downgrade Gaps in `ChangePlanDialog`:**
     - `features/billing/queries.ts` lacks hooks for `createSubscriptionCheckout` and `verifySubscriptionPayment`; `ChangePlanDialog` only uses one-time orders (`/billing/checkout/order`).
     - Selecting `FREE` in `ChangePlanDialog` posts to `/plans/subscription/change` (`requestSubscriptionChange`, which only logs a manual support request instead of downgrading/cancelling).
     - Checkout options omit `prefill` (`name`, `email`), don't listen to Razorpay `payment.failed` events, and don't subscribe to Socket.IO `billing:payment_success` / `billing:subscription_activated` events.
     - No visual **Test Mode** banner when `keyId.startsWith("rzp_test_")` (or backend mode is `test`).
  3. **No Platform Admin Billing Console:** `usePlatformPayments` and `useIssuePlatformRefund` exist in `features/billing/queries.ts`, but there are no pages under `src/app/platform/(portal)/` (e.g., Payments & Refunds, Invoices, Subscriptions) and no entries in `src/config/routes.ts` or `PLATFORM_NAV_GROUPS`.
  4. **Invoice PDF / Printable Receipt:** `InvoicesTable` checks `inv.pdfUrl`, which is `null` on auto-generated Razorpay checkout invoices. A printable receipt / server-generated PDF or HTML receipt download is needed.

---

## 2. Target Payment Architecture (Test Now → Production Later)

### Billing Mode Strategy (Clarify Before Implementation)

1. **Checkout Model:**
   - **Recommended Hybrid:** Use **Razorpay Subscriptions** (`/billing/subscriptions`) for `MONTHLY` and `ANNUAL` recurring plans, and **Razorpay Orders** (`/billing/checkout/order`) for `LIFETIME` / one-time plans (or keep One-Time Orders as primary for Phase 1 if you want simpler Test Mode testing without e-Mandate/UPI Autopay setup, then enable Recurring Subscriptions).
2. **Environment Isolation (`test` vs `live`):**
   - Backend validates `RAZORPAY_MODE=test | live`.
   - In `test` mode: requires `RAZORPAY_KEY_ID` starting with `rzp_test_`.
   - In `live` mode: requires `RAZORPAY_KEY_ID` starting with `rzp_live_`, non-placeholder `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`, and forbids `rzp_test_` when `NODE_ENV=production` & `RAZORPAY_MODE=live`.
   - Razorpay Plan IDs on `plans` are stored per-mode (e.g., `razorpayPlanIds: { test?: { monthly?, yearly? }, live?: { monthly?, yearly? } }` or separate test/live columns) so Test IDs never leak into Production.

---

## 3. Implementation Plan by Repository

### Phase 1: `nodejs-backend` — Configuration, Schema & Mode Safety

1. **Environment & Client Guardrails (`src/config/env.ts`, `src/modules/billing/providers/razorpay/razorpay.client.ts`):**
   - Add `RAZORPAY_MODE: z.enum(['test', 'live']).default('test')` and `RAZORPAY_AUTO_CAPTURE: bool(true)`.
   - Validate key prefix matches `RAZORPAY_MODE` (`rzp_test_` for `test`, `rzp_live_` for `live`). In `NODE_ENV === 'production'` with `RAZORPAY_MODE === 'live'`, require `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` with non-placeholder values.
   - Add `getRazorpayMode()` and `getPublicBillingConfig()` returning `{ provider: 'razorpay', mode, configured, currency }` (never returning secrets).
2. **Database Schema & Migration (`src/db/schema/billing/plans.ts`, `payments.ts`, `subscriptions.ts`):**
   - Add mode-aware Razorpay plan storage (e.g., `razorpayPlanIds` JSONB `{ test?: { monthly?: string; yearly?: string }; live?: { monthly?: string; yearly?: string } }` alongside existing columns, plus a Drizzle migration).
   - Add `mode` (`'test' | 'live'`) metadata/column on `Payment` and `Subscription` records so test transactions are distinguishable from live transactions in analytics/platform views.
   - In `updatePlan` (`billing-plans-entitlements.service.ts`), clear cached Razorpay plan IDs when `priceMonthlyMinor`, `priceYearlyMinor`, or `currency` changes.
3. **Fix Refund Constraint Bug (`billing-payments.service.ts`, `refunds.ts`):**
   - Change `status: 'PENDING'` on line 1236 of `billing-payments.service.ts` to `'INITIATED'` (matching `Refund_status_check`), and align `existingRefundedSum` filter.
   - On full refund in `issuePaymentRefund`, if the tenant's subscription has `provider === 'razorpay'` and `providerSubscriptionId`, cancel it at Razorpay (`cancelRazorpaySubscription(sub.providerSubscriptionId, false)`).

### Phase 2: `nodejs-backend` — Checkout, Capture, Subscriptions & Webhooks

1. **Order Capture Verification (`razorpay.orders.ts`, `billing-payments.service.ts`):**
   - Pass `payment_capture: 1` (or capture explicitly via `razorpay.payments.capture(paymentId, amountMinor, currency)` in `verifyTenantOrderPayment` if `rzpPayment.status === 'authorized'`), guaranteeing no uncaptured authorizations unlock paid plans.
2. **Subscription Checkout & Verification Hardening (`billing-payments.service.ts`):**
   - Link the initial pending `Payment` record properly or resolve/update it by `metadata.providerSubscriptionId` during `verifyTenantSubscriptionPayment` so no orphaned `CREATED` payment row remains.
   - Guard `verifyTenantSubscriptionPayment` with a `SELECT ... FOR UPDATE` / idempotency check by `providerPaymentId` so concurrent/retried verifications never create duplicate invoices or subscription events.
   - Support switching from an existing active Razorpay subscription to a new plan (cancel previous `providerSubscriptionId` once the new one activates).
   - Ensure `createTenantSubscriptionCheckout` uses mode-scoped `razorpayPlanIds[env.RAZORPAY_MODE]`.
3. **Complete Webhook Event Handling (`razorpay.webhooks.ts`, `billing-payments.service.ts`):**
   - Handle `subscription.charged`: extract `payload.payment.entity` + `payload.subscription.entity`, idempotently upsert the renewal `Payment` (`PAID`), generate a numbered GST `Invoice`, update `currentPeriodStart` / `currentPeriodEnd`, and emit `billing:payment_success`.
   - Handle `subscription.cancelled`, `subscription.completed`, `subscription.paused`, `subscription.resumed`, `subscription.halted`, `subscription.pending`: update subscription status, log `SubscriptionEvent`, downgrade `tenants.plan` to `FREE` upon final cancellation/completion/expiration, and clear caches.
   - Handle `payment.failed` on subscriptions as well as orders (record failed attempt + notify workspace admins).
4. **Public/Tenant Billing Config & Invoice Printable/PDF Support:**
   - Expose `GET /api/v1/billing/config` (returns `{ mode: 'test' | 'live', configured: boolean, currency: string }`).
   - Add `GET /api/v1/billing/invoices/:invoiceId/receipt` or generate/store HTML/PDF receipt so invoice downloads work cleanly without external `pdfUrl`.
5. **Backend Tests:**
   - Extend `test/razorpay-*.test.ts` for `RAZORPAY_MODE` validation, `issuePaymentRefund` status `'INITIATED'`, `authorized` capture flow, `subscription.charged` renewal invoice/payment creation, and idempotent verification.

### Phase 3: `nextjs-frontend` — Tenant Billing, Checkout UX & Realtime Sync

1. **Permissions & Route Constants (`src/config/permissions.ts`, `src/config/routes.ts`):**
   - Add `BILLING_MANAGE: "billing:manage"` to `TENANT_PERMISSIONS`.
   - Gate `src/app/(app)/w/[tenantSlug]/settings/billing/page.tsx` and `settings-nav.tsx` on `TENANT_PERMISSIONS.BILLING_READ` (with checkout/cancel actions gated on `TENANT_PERMISSIONS.BILLING_MANAGE`).
   - Register new platform billing routes in `PLATFORM_ROUTES` (`PAYMENTS`, `INVOICES`, `SUBSCRIPTIONS`).
2. **Expose `PaymentsTable` & Printable Invoice Receipt (`settings/billing/page.tsx`, `invoices-table.tsx`):**
   - Render `<PaymentsTable />` on `/settings/billing` (e.g., alongside `<InvoicesTable />` or tabbed under Billing History: **Invoices** & **Payments**).
   - Add a **Print / Download Receipt** action inside the `InvoicesTable` detail `Sheet` (or wire `/billing/invoices/:id/download`) when `inv.pdfUrl` is null.
3. **Upgrade `ChangePlanDialog` & Billing Hooks (`src/features/billing/*`, `src/features/plans/*`):**
   - Add `useBillingConfig`, `useCreateSubscriptionCheckout`, and `useVerifySubscriptionPayment` hooks in `src/features/billing/queries.ts`.
   - Support both recurring subscription checkout (monthly/annual) and one-time order checkout (lifetime/one-time) cleanly, plus real downgrade/cancellation when switching to `FREE`.
   - Pass tenant/user `prefill` (`name`, `email`) into `new window.Razorpay({...})`.
   - Listen to `gateway.on("payment.failed", ...)` in Razorpay Checkout modal to display specific failure reasons immediately.
   - Show a clear **"Razorpay Test Mode"** badge/notice inside `ChangePlanDialog` and `/settings/billing` whenever `mode === "test"` (or `keyId.startsWith("rzp_test_")`), with quick info during QA.
   - Subscribe to Socket.IO `billing:payment_success` and `billing:subscription_activated` via `useSocketEvent` so UI state updates automatically even if the user closes the modal mid-redirect and a webhook confirms payment.
4. **Pricing Page Polish (`src/app/(marketing)/pricing/page.tsx`):**
   - Keep `Get Started` → `/register` for unauthenticated visitors; optionally detect authenticated sessions or clarify billing FAQ payment methods (Cards, UPI, Netbanking, Wallets via Razorpay).

### Phase 4: `nextjs-frontend` — Platform Operator Billing Console

1. **Platform Payments & Refunds Page (`/platform/payments`):**
   - Build `PlatformPaymentsTable` using existing `usePlatformPayments` and `useIssuePlatformRefund` hooks, showing tenant, order/payment IDs, method, mode (`test`/`live`), status, and an **Issue Refund** dialog (<= 4 fields: full/partial amount, reason) gated by `PLATFORM_PERMISSION_KEYS.BILLING_MANAGE`.
2. **Platform Invoices & Subscriptions Views (`/platform/invoices`, `/platform/subscriptions`):**
   - Wire existing `/billing/platform/invoices` and `/plans/platform/subscriptions` APIs into Platform sidebar under a **Billing & Revenue** group (gated by `BILLING_READ`).
   - Surface tenant payment/invoice history inside `TenantInspector` (`/platform/tenants/[id]`).

### Phase 5: Verification & Cutover Testing

- Run `npm run check` (`format:check`, `typecheck`, `lint`, `test`) and `npm run build` in `nextjs-frontend`.
- Run `npm run preflight` (`typecheck`, `lint`, `test`, `build`, `db:check`) in `nodejs-backend`.
- End-to-end Test Mode verification (Checkout → Signature Verify → Payment + Invoice + GST + Subscription Active → Cancel → Refund → Webhook Replay Idempotency).

---

## 4. Required Items & Actions From Your End (Razorpay)

### A. Current Test Mode Configuration & Multi-Developer Setup

#### 1. Existing Test Credentials & Webhook Endpoint

- **Test Key ID (`RAZORPAY_KEY_ID`):** `rzp_test_U97llkstuZDoAR` (safe public identifier used by browser Checkout).
- **Test Key Secret (`RAZORPAY_KEY_SECRET`):** Configured — store **only** in each developer's gitignored `nodejs-backend/.env` and share via a password manager / encrypted secret channel. **Never commit `RAZORPAY_KEY_SECRET` or `RAZORPAY_WEBHOOK_SECRET` to git** (`docs/`, `.env.example`, or code).
- **Dev 1 Webhook Tunnel Base URL:** `https://unrevised-euphemism-headstand.ngrok-free.dev`
  - **Exact Razorpay Webhook URL to configure in Dashboard:**
    `https://unrevised-euphemism-headstand.ngrok-free.dev/api/v1/billing/webhooks/razorpay`
    _(Make sure the full path `/api/v1/billing/webhooks/razorpay` is set in Razorpay Dashboard, not just the root domain, and forward ngrok to backend port `3009`: `ngrok http 3009`.)_
- **Test Webhook Secret (`RAZORPAY_WEBHOOK_SECRET`):** Copy the secret created for this webhook in Razorpay Dashboard into `nodejs-backend/.env`.

**`nodejs-backend/.env` (Test Mode template for each developer):**

```env
RAZORPAY_MODE=test
RAZORPAY_KEY_ID=rzp_test_U97llkstuZDoAR
RAZORPAY_KEY_SECRET=<paste-test-key-secret-locally-never-commit>
RAZORPAY_WEBHOOK_SECRET=<paste-your-own-webhook-secret-locally-never-commit>
RAZORPAY_CURRENCY=INR
```

> **Note on `nextjs-frontend/.env.local`:** No Razorpay secrets are needed on the frontend. Checkout receives the public `keyId` dynamically from `POST /api/v1/billing/checkout/order` or `POST /api/v1/billing/subscriptions` via the Next.js BFF proxy.

---

#### 2. Two-Developer Workflow (Why `https://unrevised-euphemism-headstand.ngrok-free.dev` Won't Work for Developer 2)

Yes — your understanding is correct:

- An `ngrok` URL (`https://unrevised-euphemism-headstand.ngrok-free.dev`) tunnels traffic **only to the single machine running that `ngrok` process** (Developer 1's laptop).
- **What still works for Developer 2 without ngrok:** Both developers can share the same `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in their local `nodejs-backend/.env` to create orders/subscriptions, complete Razorpay Checkout in the browser, and verify signatures synchronously (`POST /checkout/verify` or `/subscriptions/verify`).
- **What does NOT work via Developer 1's ngrok URL:** Asynchronous Razorpay webhooks (`payment.captured`, `subscription.charged`, `refund.processed`, etc.) sent to Developer 1's ngrok URL will only hit Developer 1's local backend (whose local DB does not have Developer 2's `order_xxx` / `Payment` rows), and will fail with `502`/tunnel offline whenever Developer 1's laptop/ngrok is off.

**Recommended Setup for 2 Developers:**

1. **Both devs share `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET`** in their local `nodejs-backend/.env` for checkout + verify flows.
2. **Each dev uses their own Webhook for local webhook testing (Razorpay Test Mode allows multiple webhooks):**
   - **Dev 1:** Keeps Webhook #1 → `https://unrevised-euphemism-headstand.ngrok-free.dev/api/v1/billing/webhooks/razorpay` (with Dev 1's `RAZORPAY_WEBHOOK_SECRET` in Dev 1's `.env`).
   - **Dev 2:** Runs their own tunnel (`ngrok http 3009` or `cloudflared tunnel --url http://localhost:3009`) and adds **Webhook #2** in Razorpay Test Mode → `https://<dev2-tunnel-domain>/api/v1/billing/webhooks/razorpay` (with Dev 2's `RAZORPAY_WEBHOOK_SECRET` in Dev 2's `.env`).
   - _Backend safeguard (Phase 2):_ Because Razorpay broadcasts Test Mode events to all active Test Mode webhooks, our webhook handler must return `200 OK` (`IGNORED_NOT_LOCAL`) when an `order_id`/`subscription_id` belongs to the other developer's local DB, rather than throwing a `4xx`/`5xx` that triggers Razorpay retries.
3. **Alternative (Zero cross-noise):**
   - Use a **local signed-webhook test script** (`X-Razorpay-Signature` + `x-razorpay-event-id` signed with `RAZORPAY_WEBHOOK_SECRET`) to test webhook handlers offline without ngrok, **or** deploy one shared **staging API** (`https://api-staging.<domain>/api/v1/billing/webhooks/razorpay`) as the single team webhook target, **or** have Dev 2 use a separate Razorpay Test account.

---

### B. Razorpay Dashboard Checklist (Test Mode — Needed Now)

1. **Verify Test Mode Toggle:** Log in at [dashboard.razorpay.com](https://dashboard.razorpay.com) and confirm the top toggle is set to **Test Mode**.
2. **Test API Keys:** Confirmed (`rzp_test_U97llkstuZDoAR` + secret stored locally in `nodejs-backend/.env`).
3. **Configure Test Webhook(s):**
   - In **Account & Settings → Webhooks** (in **Test Mode**):
     - **Dev 1 Webhook URL:** `https://unrevised-euphemism-headstand.ngrok-free.dev/api/v1/billing/webhooks/razorpay`
     - **Dev 2 Webhook URL (if testing webhooks locally):** `https://<dev2-tunnel-domain>/api/v1/billing/webhooks/razorpay`
     - **Secret:** Match each developer's `RAZORPAY_WEBHOOK_SECRET` in `nodejs-backend/.env`.
     - **Active Events to Enable:**
       - `payment.authorized`
       - `payment.captured`
       - `payment.failed`
       - `order.paid`
       - `subscription.authenticated`
       - `subscription.activated`
       - `subscription.charged`
       - `subscription.pending`
       - `subscription.halted`
       - `subscription.cancelled`
       - `subscription.completed`
       - `refund.created`
       - `refund.processed`
       - `refund.failed`
4. **Payment Capture Setting:**
   - In **Account & Settings → Payment Capture Settings**, ensure **Automatic Capture** is enabled (we will also enforce capture in backend code as defense-in-depth).
5. **Enable Subscriptions Product (if using recurring auto-billing):**
   - In Razorpay Dashboard, ensure **Subscriptions** is enabled for Test Mode (available by default in Test Mode on most accounts).
6. **Test Checkout Credentials (for QA):**
   - Use Razorpay's official test cards, `success@razorpay` UPI VPA, and test Netbanking options during Test Mode verification (no real money is charged).

---

### C. For Production / Live Mode (Needed Later Before Launch)

1. **Complete Razorpay KYC & Website Compliance:**
   - Submit business PAN, GSTIN (if registered), bank account details, and business documents in Razorpay Dashboard.
   - Ensure your public website has live, accessible pages required by Razorpay compliance:
     - **About Us / Business Description**
     - **Contact Us** (with support email/phone/address)
     - **Privacy Policy**
     - **Terms & Conditions**
     - **Refund & Cancellation Policy**
     - **Pricing Page** (`/pricing`) matching your live plans.
   - Request activation of **Subscriptions / Recurring Payments** (e-Mandate, Card Standing Instructions, UPI Autopay) and **International Payments** (if charging non-INR currencies like USD).
2. **Generate Live API Keys:**
   - Switch Razorpay Dashboard toggle to **Live Mode**.
   - Go to **Account & Settings → API Keys → Generate Live Key**.
   - Update production secrets manager / `.env`:
     - `RAZORPAY_MODE=live`
     - `RAZORPAY_KEY_ID=rzp_live_xxxxxxxxxxxxx`
     - `RAZORPAY_KEY_SECRET=<live_secret>`
3. **Create Separate Live Webhook:**
   - While in **Live Mode**, go to **Account & Settings → Webhooks → Add New Webhook**:
     - **Webhook URL:** `https://<your-production-api-domain>/api/v1/billing/webhooks/razorpay` (must be HTTPS).
     - **Secret:** New strong secret → set as `RAZORPAY_WEBHOOK_SECRET` in production backend env.
     - Enable the **same 14 events** listed in Test Mode above.
4. **Domain / CORS / CSP Check:**
   - Confirm production frontend domain uses `https://` (`NEXT_PUBLIC_APP_PROTOCOL=https`) and `src/proxy.ts` CSP allows Razorpay domains (already configured for `checkout.razorpay.com`, `api.razorpay.com`, `lumberjack.razorpay.com`).
5. **Live Smoke Test:**
   - Create/use a low-value test plan (e.g., ₹1 or ₹10), complete 1 real checkout end-to-end, verify webhook delivery + invoice generation in DB, then test a full refund from `/platform/payments` to confirm live settlement & refund webhooks.

---

## 5. Key Decisions to Confirm Before Coding

1. **Billing Flow Preference:** Should monthly/annual plans use **Razorpay Subscriptions (auto-renewing)** by default (with One-Time Orders for `LIFETIME` plans), or start with **One-Time Orders** only?
2. **Primary Currency:** Should all default seeded plans remain in **INR** (Razorpay's primary rail, with GST 18% breakdown already implemented in `billing.tax.ts`), or do you also plan to accept **USD/international cards**?
3. **Platform Admin Console Scope:** Should we include `/platform/payments` (with refund actions), `/platform/invoices`, and `/platform/subscriptions` in this branch, or focus strictly on tenant checkout + backend fixes first?

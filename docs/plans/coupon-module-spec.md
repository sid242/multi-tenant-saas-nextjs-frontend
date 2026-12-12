# Coupon module specification

Date: 11 December 2026. Based on backend `0d0ba5d` and frontend `00826b3`. Written from reading the code; nothing was run or changed. Items marked **Confirm** need a check before building. Razorpay behaviour must be checked against their current documentation before the subscription phase.

## 1. Goal and scope

Let platform staff create discount codes. A tenant owner enters a code at checkout and pays less on the first payment. Staff can see usage and turn codes off.

**Version 1 (this document)**

- Percent or fixed-amount discount.
- Applies to the first payment only. One coupon per payment, no stacking.
- Works on the one-time order checkout (`createTenantOrderCheckout`).
- Platform screens for managing coupons, tenant field for entering a code.

**Later phases**: recurring discounts on Razorpay subscriptions, referral and partner codes, auto-applied campaigns, upgrade rules.

**Not in version 1**: free-plan grants. Those belong to the grant flow in `plan-grant-fixes.md`.

## 2. What exists today

- `Payment` records the price: the server computes the amount from `Plan.priceMonthlyMinor` or `priceYearlyMinor`, writes a `Payment` (status `CREATED`, `metadata` has `planKey`, `planId`, `billingInterval`, `mode`) and creates the Razorpay order. Verify and webhook compare Razorpay's amount to `localPayment.amountMinor`.
- `activatePaidOrder` is idempotent (row lock on `Payment`, early return if already paid). It extends the period, upserts the subscription, generates the invoice and writes a `PURCHASED` event.
- Prices are tax-inclusive. `calculateGstBreakdown(payment.amountMinor)` backs the GST out of the paid amount (default 18%, CGST+SGST or IGST).
- `Invoice.discountMinor` exists (default 0) and nothing sets it. `Subscription.couponId` (text) exists and nothing uses it. There is no coupon table.
- Minimum order is 100 paise.
- Recurring path: Razorpay plans are created at base price and stored in `Plan.razorpayPlanIds`. `createRazorpaySubscription` takes only plan, count, quantity, notify, start time and notes.
- Permissions are `resource:action`. Platform keys live in `PLATFORM_PERMISSIONS` with seed migrations like `drizzle/0110_blog_permission_catalogue.sql`.

## 3. Rules

1. The server always recomputes the discount. The browser sends only the code.
2. Codes are case-insensitive and stored upper-case, 3 to 32 characters, `A-Z 0-9 - _`.
3. Discount is applied to the tax-inclusive plan price. GST on the invoice is calculated on the discounted amount.
4. The final amount can be 0 only for a 100% coupon (see 6.4). Otherwise the minimum is 100 paise. A coupon that would push the amount below that is rejected, not rounded up.
5. One redemption per tenant per coupon. A coupon can also have a global limit.
6. A redemption is reserved when the order is created and becomes final only when the payment succeeds.
7. Error messages for unknown, expired, exhausted and not-eligible codes are the same generic text, so codes cannot be guessed and probed.

## 4. Data model

Both tables are platform data (scope primary). Add them to `PRIMARY_ONLY_TABLES` in `src/db/tenancy/tenant-tables.ts`, like `SignupIntent`. Use the existing helper columns.

### Coupon

| Column                          | Type                  | Notes                                                   |
| ------------------------------- | --------------------- | ------------------------------------------------------- |
| id                              | uuid pk               |                                                         |
| code                            | text                  | stored upper-case; unique index on `code`               |
| name                            | text                  | internal name                                           |
| description                     | text null             | internal                                                |
| type                            | text                  | CHECK `PERCENT` or `FIXED_AMOUNT`                       |
| percentOff                      | integer null          | 1 to 100 when type is PERCENT                           |
| amountOffMinor                  | integer null          | > 0 when type is FIXED_AMOUNT                           |
| currency                        | text null             | required for FIXED_AMOUNT, must match the plan currency |
| maxDiscountMinor                | integer null          | cap for percent coupons                                 |
| validFrom                       | timestamptz null      |                                                         |
| validUntil                      | timestamptz null      |                                                         |
| maxRedemptions                  | integer null          | global limit; null means unlimited                      |
| redeemedCount                   | integer, default 0    |                                                         |
| allowedPlanKeys                 | text[] null           | null means all paid plans                               |
| allowedIntervals                | text[] null           | `MONTHLY`, `ANNUAL`                                     |
| firstPurchaseOnly               | boolean, default true | tenant has no previous paid payment                     |
| isActive                        | boolean, default true |                                                         |
| version                         | integer, default 1    | bumped on each edit; saved with each redemption         |
| createdByStaffId                | uuid                  |                                                         |
| createdAt, updatedAt, deletedAt |                       | helper columns                                          |

CHECK constraints: exactly one of `percentOff` and `amountOffMinor` set, matching `type`; `validUntil > validFrom` when both are set.

### CouponRedemption

| Column                | Type             | Notes                                   |
| --------------------- | ---------------- | --------------------------------------- |
| id                    | uuid pk          |                                         |
| couponId              | uuid fk          |                                         |
| tenantId              | uuid fk          |                                         |
| userId                | uuid             | who entered the code                    |
| paymentId             | uuid fk, unique  | one redemption per payment              |
| status                | text             | CHECK `RESERVED`, `APPLIED`, `RELEASED` |
| originalAmountMinor   | integer          | price before discount                   |
| discountMinor         | integer          |                                         |
| finalAmountMinor      | integer          |                                         |
| couponVersion         | integer          |                                         |
| reservedUntil         | timestamptz      | order expiry                            |
| appliedAt, releasedAt | timestamptz null |                                         |

Unique index on `(couponId, tenantId)` where `status IN ('RESERVED','APPLIED')`, so a tenant can try again after a release.

Also: `Payment.metadata` gets a `coupon` snapshot `{ code, couponId, couponVersion, discountMinor, originalAmountMinor }`. Use the existing `Subscription.couponId` for the coupon used on the first payment, and `Invoice.discountMinor` for the invoice.

**Confirm:** whether `Payment.metadata` is typed JSON and whether `Invoice` needs a discount line item column.

## 5. Permissions

Platform permissions, added to `PLATFORM_PERMISSIONS` and seeded by a migration in the pattern of `0110`:

- `coupons:read`, `coupons:create`, `coupons:update`, `coupons:delete`
- Granted to `SUPER_ADMIN` and `BILLING_STAFF`. Creating coupons above a chosen discount (for example 50%) can be limited to `SUPER_ADMIN`.

Tenants need no new permission. Entering a code uses the existing `billing:manage` that checkout already needs.

## 6. Behaviour

### 6.1 Validate (preview)

`POST /billing/coupons/validate` body `{ code, planKey, billingInterval }`, tenant-scoped, needs `billing:manage`. Returns `{ valid, originalAmountMinor, discountMinor, finalAmountMinor, expiresInfo? }` or a generic invalid result. It reserves nothing. Rate limit: 10 requests per minute per user and per tenant. **Confirm** the rate-limit helper used elsewhere in the backend.

### 6.2 Create order with a code

`createTenantOrderCheckout` accepts an optional `couponCode`. In one database transaction:

1. Load the plan price (existing logic).
2. Load the coupon `FOR UPDATE`. Check active, not deleted, dates, plan and interval, `firstPurchaseOnly`, currency and the tenant has no live reservation or applied redemption for it.
3. Compute `discountMinor`. Percent: `floor(price * percentOff / 100)`, capped by `maxDiscountMinor`. Fixed: `min(amountOffMinor, price)`.
4. Reserve the global slot atomically: `UPDATE Coupon SET redeemedCount = redeemedCount + 1 WHERE id = $1 AND (maxRedemptions IS NULL OR redeemedCount < maxRedemptions)`. If no row is updated, return the generic invalid error.
5. Insert `CouponRedemption` (`RESERVED`, `reservedUntil` = order expiry) and the `Payment` with the discounted `amountMinor` and the coupon snapshot in `metadata`.
6. Create the Razorpay order for the discounted amount.

The existing 15-minute order reuse must include the coupon in its key. A reused order must not apply a different code.

### 6.3 Payment success

Inside `activatePaidOrder`, in the same transaction and after the payment row lock:

- Set the redemption to `APPLIED`, `appliedAt = now`.
- Set `Subscription.couponId`.
- Invoice: set `discountMinor`, add a discount line, compute GST on the discounted total (`calculateGstBreakdown` already works from the amount paid, so pass the discounted amount).
- Add the coupon code and discount to the `PURCHASED` event metadata.

Verify and webhook paths already compare Razorpay's amount to `localPayment.amountMinor`, so they keep working because the local amount is already discounted.

### 6.4 100% coupons

If the final amount is 0, skip Razorpay. Create the `Payment` as `PAID` with provider `manual` (the provider check already allows it), call the same `activatePaidOrder` path, generate a zero-value invoice. Mark the subscription `isComplimentary` only if you adopt the grant-fix doc, and set the period end normally. Require `SUPER_ADMIN` to create 100% coupons, and always set `maxRedemptions`.

### 6.5 Release

A redemption goes `RELEASED` and the global counter goes down by one when:

- the order expires or fails (new job `release-expired-coupon-reservations` every 5 minutes, using `reservedUntil`; add it to the maintenance worker),
- the payment is cancelled or fails (webhook `payment.failed` and the existing failure handling),
- the tenant requests a new order with another code while one is reserved.

A refund after payment does not release the redemption in version 1. Decide this (section 11).

### 6.6 Editing and deleting

Staff cannot change `code`, `type` or the value after the first redemption. They can change dates, limits and `isActive`. Any edit bumps `version`. Delete is soft delete and is blocked while reservations exist.

## 7. API

Platform (platform permissions):

- `GET /platform/coupons` (list, filter, search, page)
- `POST /platform/coupons`
- `GET /platform/coupons/:id` (with usage totals)
- `PATCH /platform/coupons/:id`
- `DELETE /platform/coupons/:id`
- `GET /platform/coupons/:id/redemptions`

Tenant:

- `POST /billing/coupons/validate`
- `couponCode` field added to the order checkout DTO

Every platform write logs a platform audit action (`coupon.created`, `coupon.updated`, `coupon.deleted`) with before and after values.

Validate every body with Zod, `.strict()`. Place the module at `src/modules/coupons/` with `coupons.routes.ts`, `.service.ts`, `.repository.ts`, `.dto.ts`, `.permissions.ts` and tests, and register it in `modules.registry.ts`.

## 8. Frontend

- `change-plan-dialog.tsx`: "Have a coupon?" field, Apply button calling validate, shows original price, discount and final price. Clears if the plan or interval changes. Only the code is sent to checkout.
- Onboarding checkout: same field. Carry `?coupon=CODE` in the plan hint (`src/lib/plans/plan-hint.ts`, `appendPlanHintParams`, `validatePlanHint`) and add a nullable `couponCode` to `SignupIntent`, so a code survives signup. Re-validate the code when checkout opens; do not trust the stored value.
- Platform: `src/app/platform/(portal)/coupons` list and create/edit form, redemption history, and usage summary. Feature folder `src/features/coupons/` with `api.ts`, `schemas.ts`, `queries.ts`, `keys.ts`, components, like the plans feature.
- Invoices and billing history show the coupon and the discount.
- All text in English and Hindi. Coupon types and statuses as constants with the `toEnum` helper.

## 9. Security

- Unknown, expired, used up and wrong-plan codes return the same message. Log the real reason on the server.
- Rate limit validate and checkout per user, tenant and IP.
- Codes are random by default (staff can still choose vanity codes). Use at least 8 characters for generated codes.
- Never trust a price or discount from the browser.
- Audit every create, edit and delete. Alert on redemptions that spike.

## 10. Tests

- Percent and fixed maths, cap, rounding, currency mismatch, and a discount that would go below 100 paise.
- Eligibility: dates, plan, interval, `firstPurchaseOnly`, inactive, deleted.
- Concurrency: two tenants racing for the last redemption, and the same tenant double-clicking. Exactly one wins, no double count.
- Reservation lifecycle: create, pay, expire, fail, release; counters stay correct.
- `activatePaidOrder` runs twice (webhook plus verify) and applies the redemption once.
- Verify and webhook amount check with a discounted order.
- Invoice: `discountMinor`, GST on the discounted amount, discount line.
- 100% coupon path creates no Razorpay order and still produces an invoice.
- Permissions: staff without `coupons:create` is rejected; tenant user without `billing:manage` cannot validate.
- Rate limit and generic error text.
- Frontend: apply, clear on plan change, error state, Hindi labels.

## 11. Open decisions

1. Does a refund release the coupon redemption?
2. May a tenant use several different coupons over time, or only one ever?
3. Are percent coupons capped by default?
4. Should first-purchase-only look at any previous paid payment or only the same plan?
5. Do 100% coupons count as revenue or as complimentary grants in reports?
6. Which staff limit applies to high-value coupons?

## 12. Phases

| Phase | Work                                                                                                                                                                                                                                                                                                                                                  |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | Migration (tables, permissions), coupons module CRUD, audit, platform screen                                                                                                                                                                                                                                                                          |
| 2     | Validate endpoint, order checkout integration, reserve, apply and release jobs, invoice discount                                                                                                                                                                                                                                                      |
| 3     | Tenant UI, signup carry (`SignupIntent.couponCode`), Hindi text                                                                                                                                                                                                                                                                                       |
| 4     | 100% coupons and reports                                                                                                                                                                                                                                                                                                                              |
| 5     | Recurring subscriptions: use Razorpay offers (`offer_id` on subscription create) or a separate discounted Razorpay plan per coupon. **Check the current Razorpay Offers documentation first**, including whether offers are available on this account and how a discounted first charge appears in webhooks. Then extend `createRazorpaySubscription` |
| 6     | Referral and partner codes, campaigns                                                                                                                                                                                                                                                                                                                 |

Do the plan-grant fixes first (writer consolidation especially), because a 100% coupon and a free grant both change subscription state.

## 13. Not checked

I did not run anything. I did not verify Razorpay Offers support (phase 5), the metadata and invoice column types, the rate-limit helper, the exact failure and expiry handlers for payments, or how tax is shown on the front end invoice view. Treat those as open until read in the repo.

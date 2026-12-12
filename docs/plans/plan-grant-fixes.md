# Fixes for staff plan grants (plans given without payment)

Date: 11 December 2026. Based on backend `0d0ba5d` and frontend `00826b3`. Written from reading the code; nothing was run or changed in the repos. Items marked **Confirm** need a check in the repo before building.

## 1. What exists today

Platform staff can already give a tenant any plan without a payment.

| Route                                            | Code                                                        | Permission                  |
| ------------------------------------------------ | ----------------------------------------------------------- | --------------------------- |
| `POST /billing/platform/subscriptions/assign`    | `assignSubscription` in `billing-subscriptions.service.ts`  | `billing:manage` (platform) |
| `PUT /billing/platform/tenants/:id/subscription` | `updatePlatformTenantSubscription`, same file               | `billing:manage`            |
| `PATCH /platform/tenants/:id/subscription`       | `updateTenantSubscription` in `platform-tenants.service.ts` | `billing:manage`            |
| `PATCH /platform/tenants/:id` (field `plan`)     | `updateTenantPlatformFields`                                | tenants permission          |

The assign flow creates or updates the subscription with `provider: 'manual'` (on create), status `ACTIVE` or `TRIALING`, updates `tenants.plan`, writes a subscription event and a platform audit log, and clears the entitlement cache through `onPlanChanged`. The frontend dialog is `src/features/plans/components/assign-subscription-dialog.tsx`.

## 2. Findings and fixes

### F1. A free grant never expires (High)

- `assignSubscription` does not set `currentPeriodEnd`. An `ACTIVE` grant lasts forever.
- The only expiry job, `expire-trialing-subscriptions` in `maintenance.worker.ts`, handles `TRIALING` rows by `trialEndsAt`.
- `isTrial: true` defaults to 14 days, hard-coded, not the plan's `trialDays`.

**Fix**

1. Add columns to `Subscription`:
   - `isComplimentary` boolean, default false
   - `grantReason` text
   - `grantedByStaffId` uuid (nullable, references platform staff)
2. Use the existing `currentPeriodEnd` as the grant end date.
3. Grant types in the API: `TRIAL` (uses `trialEndsAt`, default from the plan's `trialDays`), `COMPLIMENTARY` (needs an end date), and `PERMANENT` (no end date, see F5 for who may do it).
4. New daily job `expire-complimentary-subscriptions` in the maintenance worker: find `ACTIVE`, `provider = 'manual'`, `isComplimentary = true`, `currentPeriodEnd < now`. Move them to the default plan (same steps as `cancelTenantSubscription` with `immediately`: set the free plan, write a subscription event, call `onPlanChanged`).
5. Reminder job: notify the workspace owners and the granting staff member 7 days and 1 day before the end, using the existing `notify()` service. Add a short English and Hindi text for both.
6. Add subscription event types for `GRANTED` and `GRANT_EXPIRED`. **Confirm** whether the event `type` column has a CHECK constraint to update.

### F2. No reason required (Medium)

`internalNotes` is optional free text.

**Fix:** add `reason` (minimum 10 characters) to the assign DTO, required whenever the grant is `COMPLIMENTARY` or `PERMANENT`. Store it in `grantReason` and in the audit log metadata. Keep `internalNotes` for free notes.

### F3. Paying tenant keeps being charged (High)

`assignSubscription` and `updatePlatformTenantSubscription` do not look at `provider` or `providerSubscriptionId`. The tenant's own cancel flow (`cancelTenantSubscription`) does call `razorpayGateway.cancelRazorpaySubscription`, and the staff routes do not. Also, when a row already exists, the update branch of `assignSubscription` does not set `provider` back to `manual`.

Result (not tested): a tenant with an active Razorpay subscription gets a "free" plan from staff but is still charged, and a later Razorpay webhook (`subscription.charged`) can set the paid plan again.

**Fix**

1. At the start of every staff plan change, load the subscription. If `provider = 'razorpay'` and `providerSubscriptionId` is set and the status is `ACTIVE`, `TRIALING` or `PAST_DUE`, reject with `PAID_SUBSCRIPTION_ACTIVE` and a clear message.
2. Allow an explicit option `cancelProviderSubscription: 'AT_PERIOD_END' | 'IMMEDIATELY'`. It calls the same gateway cancel used by `cancelTenantSubscription`, then sets `provider = 'manual'` and `providerSubscriptionId = null` in the same update.
3. In the webhook handler for subscription events: if the local subscription's provider is `manual` or the subscription id no longer matches, log and ignore the event. Never change the plan from it. **Confirm** the current handler behaviour.
4. Show a warning in the dialog (section 4).

### F4. `prorate` field does nothing (Low)

It is in the assign DTO, and the assign function never uses it. Grants are not billed, so remove the field.

### F5. No separate permission for giving plans (Medium)

A grant needs only `billing:manage`, the same permission that edits seats and notes.

**Fix**

- New platform permission `billing:grant_plan`, added to `PLATFORM_PERMISSIONS` with a seed migration like `0110_blog_permission_catalogue.sql`. Give it to `SUPER_ADMIN`. Give it to `BILLING_STAFF` only if you want that team to grant plans.
- `billing:manage` stays for non-grant edits. Any assign that gives a paid plan without payment, any `COMPLIMENTARY` or `PERMANENT` grant, and any `LIFETIME` interval needs `billing:grant_plan`.
- Optional later: a second staff member must approve `PERMANENT` grants and any grant of the highest plan.

### F6. Free grants mixed into revenue (Medium)

Nothing marks a grant in reports.

**Fix:** exclude `provider = 'manual'` and `isComplimentary = true` from revenue, MRR and subscription-value numbers. Add a "Complimentary" badge, the end date and a filter to `platform-subscriptions-table.tsx`. **Confirm** where revenue is calculated (look in `platform.repository.ts` around the subscription queries and the analytics module).

### F7. Four writers, no single source of truth (High)

| Writer                                                                                             | Subscription event | Audit log    | Cache and `onPlanChanged` | Updates `tenants.plan`   |
| -------------------------------------------------------------------------------------------------- | ------------------ | ------------ | ------------------------- | ------------------------ |
| `assignSubscription`                                                                               | yes                | yes          | yes                       | yes                      |
| `updatePlatformTenantSubscription`                                                                 | yes                | yes          | yes                       | yes                      |
| `platform-tenants.service` `updateTenantSubscription` (`PATCH /platform/tenants/:id/subscription`) | **no**             | yes          | **no**                    | **no**                   |
| `updateTenantPlatformFields` with `plan`                                                           | no                 | tenant audit | no                        | yes, only `tenants.plan` |

The last two can change the plan or status while the entitlement cache stays old, and `tenants.plan` can disagree with the subscription's plan.

**Fix**

1. Make `billing-subscriptions.service.ts` the **only** place that changes a subscription or `tenants.plan`.
2. Delete the `PATCH /platform/tenants/:id/subscription` route and `updateTenantSubscription` in `platform-tenants.service.ts`, or make the controller call the billing service. Point the frontend at one route.
3. Remove `plan` from the tenant update DTO, or route it through the billing service.
4. Add a test and, if possible, a nightly check that `tenants.plan` equals the key of the plan in the active subscription. Alert on any difference.

### F8. Smaller points

- Validate that `trialEndsAt` and the end date are in the future, and that `endDate > startDate`.
- Seats: validate `seatCount` against the plan's limits (or at least warn).
- Notify the workspace owners when a plan is granted, changed or ends (English and Hindi).
- Record in each subscription event whether the actor is staff or the system (the field already exists).

## 3. API changes

New assign body (all validated with Zod, `.strict()`):

```ts
{
  tenantId: string,
  planKey: string,
  grantType: 'TRIAL' | 'COMPLIMENTARY' | 'PERMANENT',
  endsAt?: Date,            // required for COMPLIMENTARY; for TRIAL defaults to now + plan.trialDays
  reason?: string,          // required (min 10) for COMPLIMENTARY and PERMANENT
  billingInterval?: 'MONTHLY' | 'ANNUAL' | 'LIFETIME',
  seatCount?: number,
  billingEmail?: string,
  internalNotes?: string,
  cancelProviderSubscription?: 'AT_PERIOD_END' | 'IMMEDIATELY',
}
```

Errors: `PAID_SUBSCRIPTION_ACTIVE`, `GRANT_END_DATE_REQUIRED`, `GRANT_REASON_REQUIRED`, `PERMISSION_DENIED` (missing `billing:grant_plan`).

## 4. Frontend changes

`assign-subscription-dialog.tsx`:

- Choose plan, grant type (Trial, Complimentary until a date, Permanent), end date, reason, seats.
- If the tenant has an active paid subscription, show a warning with a choice: cancel the paid subscription at period end or immediately. The submit button is disabled until the staff member chooses.
- Hide the Permanent option and the Lifetime interval unless the staff member has `billing:grant_plan`.

`platform-subscriptions-table.tsx`: "Complimentary" badge, end date column, filter, reason in a tooltip.

`tenant-billing-card.tsx`: show "Complimentary plan until {date}", with a link to contact sales to continue.

All new labels go in the English and Hindi dictionaries, using the shared constants for grant types.

## 5. Existing data

Before turning on the expiry job, list current subscriptions with `provider = 'manual'`, status `ACTIVE`, a non-free plan and `currentPeriodEnd` empty. Billing staff review each one. Then either mark it `isComplimentary` with reason "legacy grant" and an end date, or convert it to a paid subscription. Do not auto-expire them on the first run.

## 6. Tests

- Grant with and without an end date, and trial default length from `trialDays`.
- Missing reason or end date is rejected. A user without `billing:grant_plan` cannot create a complimentary or permanent grant.
- Assign to a tenant with an active Razorpay subscription: rejected by default, works with the cancel option, and the gateway cancel is called once.
- A webhook for a replaced provider subscription does not change the plan.
- Expiry job: moves the tenant to the free plan, writes the event, clears the cache, runs twice without duplicate effects.
- Reminder job sends one notification per recipient per threshold.
- All remaining write routes produce the same events, audit entries and cache invalidation. `tenants.plan` always equals the subscription plan.
- Reports exclude complimentary grants.

## 7. Order of work

| Step | Work                                                                   | Risk                      |
| ---- | ---------------------------------------------------------------------- | ------------------------- |
| 1    | F7: one writer, remove the divergent routes                            | Medium                    |
| 2    | F3: provider check and cancel option                                   | Medium                    |
| 3    | F1, F2, F4, F5: columns, DTO, expiry and reminder jobs, new permission | Medium                    |
| 4    | F6: reports and badges                                                 | Low                       |
| 5    | Existing-data review, then enable the expiry job                       | Low, but needs staff time |
| 6    | Tests and Hindi text review                                            | Low                       |

Do this before the coupon module. A 100% coupon uses the same grant and expiry mechanism.

## 8. Not checked

I did not run the app or tests, did not read the whole webhook handler, did not locate the revenue and MRR queries, and did not read the frontend dialog code beyond its file name.

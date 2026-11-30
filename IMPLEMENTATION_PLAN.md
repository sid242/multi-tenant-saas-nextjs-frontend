# Implementation Plan (final, consolidated)

Implementation status and verified results: [progress by wave](docs/plans/implementation-progress.md).

Target repos: `sid242/nodejs-backend` (Express + Drizzle + PostgreSQL) and `sid242/nextjs-frontend` (Next.js BFF).
Audience: an AI coding agent (Antigravity). Execute tasks in wave order. One task = one branch = one PR.
This document replaces all earlier drafts (it merges the review of the backend security-critical modules, the database schema, geo/addresses, and the frontend BFF/skeleton). Companion files: `DB_ERD_GUIDE.md` and `erd/*.mermaid` (improved ER diagrams, rename map, permission scenarios).

## 0. Rules for the agent (read first)

1. **Read `AGENTS.md` and `GEMINI.md` in each repo before changing anything.** If this plan conflicts with them, follow them and note the conflict in the PR.
2. **Verify before fixing.** Every finding is tagged in its text as verified by reading code, or `[VERIFY FIRST]` (suspected, not confirmed). For `[VERIFY FIRST]` items reproduce or locate the code, write your conclusion in the PR description, and do not "fix" something that is not broken. Wave 0 lists the quick checks to run first.
3. **Naming conventions (final).**
   - DB tables: PascalCase singular (`AppRole`, `TenantMember`); columns camelCase. Existing exceptions stay (`tenant_sso_configs`, `tenant_scim_tokens`, `tenant_secrets`, the `geo` schema): do not rename them.
   - Index names `<Table>_<cols>_idx`, unique `<Table>_<cols>_unique`. Schema files are kebab-case under `src/db/schema/<domain>/`.
   - Modules: `src/modules/<name>/{name}.routes|controller|service|repository|dto.ts`. Permission keys `resource:action`, resource plural lowercase.
   - **Actor columns:** `<pastVerb>By<Entity>Id` where the suffix is `MemberId` (TenantMember), `StaffId` (PlatformStaff) or `UserId` (User). Bare `createdBy`, `updatedBy`, `createdById`, `ownerId` are forbidden (Task L1; rename map in `DB_ERD_GUIDE.md`).
   - Timestamps: only the shared helpers (`ts`, `createdAt`, `updatedAt`, `deletedAt`, all `timestamptz`); no raw `timestamp(` (Task J1).
   - Status/type columns: `CHECK` constraint or `pgEnum`, never bare text; IPs `inet`; JSON `jsonb`; money in integer minor units plus `currency`.
4. **Migrations:** change the Drizzle schema, run `npm run db:generate`; use `drizzle-kit generate --custom` for raw SQL (RLS, backfills). Never edit an applied migration. Always **expand/contract**: add nullable column, backfill in batches, switch code, enforce the constraint, drop the old column in a later release. Large tables (`AuditLog`, `UsageEvent`, `Notification`, `WhatsAppMessage`, `ChatMessage`) need batched backfills and `CREATE INDEX CONCURRENTLY`. CI runs migrations before the new code is live, so every migration must be backward compatible with the running version.
5. **Quality gate for every PR:** backend `npm run typecheck && npm run lint && npm test`; frontend `npm run check`. Add tests under `test/` (backend `tsx --test`). No task is done without tests.
6. **Fail closed.** When in doubt about access, deny. Never widen access to make a test pass.
7. **Security changes (Wave 1) are never bundled with feature work.** Do not log secrets, tokens, or policy traces to clients.
8. If a task says "ask the product owner", stop and ask; do not guess business rules (for example which old `regionId` values were access rules).

## 1. Current state: what already exists (do not rebuild)

- **Tenancy:** `Tenant`, `TenantMember`, invitations, SSO (OIDC + SAML), SCIM, slug history, tenant settings/secrets/security policies, dedicated-database mode with a primary-DB registry.
- **RBAC:** `AppModule`, `Permission` (defined per module in `*.permissions.ts`), `AppRole` (system + tenant roles with partial unique indexes), `RolePermission`, `TenantMemberRole`, `UserGroupRole`.
- **PBAC:** `Policy` (allow/deny, priority tiers, JSON condition tree), `RolePolicy` / `GroupPolicy` / `PlatformRolePolicy`, evaluator, SQL compiler (fails closed), 5-minute cache, `explainMemberAccess`. Only the `leads` module uses it today (the reference implementation).
- **RLS:** a strict generator and roles exist, ~20 tables got strict policies in migration `0038`, but 12 tables were later given fail-open policies, ~28 have none, and enforcement is behind a pilot flag (Task 1.1, 1.2).
- **Geo and addresses:** `geo.geo_entities` master (7 levels, primary DB only) and `Address` with soft geo references plus name snapshots (correct design for dedicated tenant DBs).
- **Also present:** audit log with hash chain and immutability triggers, privacy (erasure, retention, legal hold), billing with verified Razorpay webhooks, files with presigned upload and async virus scan, API keys and signed webhooks, WhatsApp, chat and Socket.IO with an access monitor, BullMQ workers, support sessions and audited impersonation, CI/CD with OIDC and SHA-pinned actions.
- **Frontend:** BFF with httpOnly cookies, same-origin CSRF checks, per-request CSP nonce, tenant resolution in `proxy.ts`, ~25 feature folders including `rbac`, `policies`, `access-simulator`, `user-groups`, `leads`.
- **Missing (this plan adds it):** departments, shifts, member data scopes, hierarchy closure table, generic assignments, PBAC actor context with team/department/geo sets, real FKs and consistent actor columns, timestamptz, and the security fixes in Wave 1.

## Wave 0: verify now (about one day, no code changes)

Run these checks first and write the results in a tracking issue. Each one decides whether a Wave 1 task is urgent.

1. **Exposed endpoints (Task M1, K1, K2).** From outside the VPC request `https://<api-host>/metrics`, `/docs`, `/docs/openapi.json`, `/admin/queues`, and the internal API path. Any 200 or 401 means block it at the ALB listener now. Document the real topology (CloudFront, ALB, nginx?).
2. **BFF path traversal (Task N1).** `curl --path-as-is -i -X POST 'https://<app>/api/proxy/tenants/../auth/login' -H 'content-type: application/json' -H 'origin: https://<app>' -d '{}'`: a BFF 404 is safe; a backend response is exploitable.
3. **Redis eviction (Task M5).** `CONFIG GET maxmemory-policy` on the instance holding BullMQ and refresh-token keys; it must be `noeviction`.
4. **RLS reality (Task 1.1).** `SELECT tablename, policyname, qual FROM pg_policies WHERE schemaname='public' ORDER BY tablename;` look for `IS NULL` in `qual` and for tenant tables with no policy. Also `SELECT rolname, rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user;` for the application role.
5. **SSO domain claims (Task D1).** List `allowed_domains` of every SSO config; look for free-mail domains and domains claimed by more than one tenant; disable suspicious configs.
6. **Column types (Task J1).** `SELECT data_type, count(*) FROM information_schema.columns WHERE table_schema='public' AND data_type LIKE 'timestamp%' GROUP BY 1;`
7. **Release safety (Task M4).** ECS services have `deploymentCircuitBreaker { enable: true, rollback: true }`; the GitHub `production` environment requires reviewers; the Node base image version (Task M3).
8. **Forged bounce webhook (Task R1).** In staging, POST `{"Type":"Notification","TopicArn":"x","Message":"{"notificationType":"Bounce","bounce":{"bouncedRecipients":[{"emailAddress":"test@example.com"}]}}"}` to the bounce webhook without any secret; an accepted request means the suppression list can be poisoned by anyone. Also check that no staff account can reset another staff member's password without a role check (Task R2).
9. **Every `[VERIFY FIRST]` in this document** (search for it). Record the outcome per item in the corresponding PR.

## Task index

| Task | Severity    | Title                                                                                                          | Wave   |
| ---- | ----------- | -------------------------------------------------------------------------------------------------------------- | ------ |
| D1   | critical    | unverified SSO domain claims allow cross-tenant account takeover                                               | Wave 1 |
| D2   | high        | bind IdP identity to the user; require verified email                                                          | Wave 1 |
| D3   | medium-high | SSRF gaps in SSO fetches                                                                                       | Wave 1 |
| D4   | medium      | tenant-scoped actions have global side effects                                                                 | Wave 1 |
| D6   | low         | JIT provisioning robustness                                                                                    | Wave 1 |
| D7   | low         | invitations, confirm accept flow                                                                               | Wave 1 |
| H4   | medium      | privacy sweeps and retention need the system DB context                                                        | Wave 1 |
| I2   | medium      | personal addresses conflict with strict RLS                                                                    | Wave 1 |
| F3   | medium      | public API runs outside the tenant DB context                                                                  | Wave 1 |
| 1.5  | high        | stop wrapping the whole HTTP request in one DB transaction                                                     | Wave 1 |
| 1.1  | high        | re-apply the strict RLS generator to every tenant table                                                        | Wave 1 |
| 1.2  | high        | RLS must not depend on a pilot flag                                                                            | Wave 1 |
| 1.3  | medium      | Tenant column integrity                                                                                        | Wave 1 |
| 1.4  | medium      | PBAC must not be forgettable                                                                                   | Wave 1 |
| R6   | low-medium  | repository mutations by id only (defense in depth)                                                             | Wave 1 |
| 1.6  | medium      | SSO enforcement grace period bug                                                                               | Wave 1 |
| 1.7  | medium      | per-request overhead in `resolveTenantContext`                                                                 | Wave 1 |
| E1   | high        | support-session "four-eyes" and tenant consent are self-asserted                                               | Wave 1 |
| E2   | high        | platform staff login hardening                                                                                 | Wave 1 |
| R2   | high        | staff password reset has no authorization guard and returns the new password                                   | Wave 1 |
| R3   | medium      | platform role assignment can launder permissions                                                               | Wave 1 |
| E3   | medium      | support tokens are accepted as full staff identity on platform routes                                          | Wave 1 |
| E4   | medium      | staff tokens are 8 h, stateless, and not revoked on logout                                                     | Wave 1 |
| E5   | medium-low  | TOTP codes are replayable                                                                                      | Wave 1 |
| E6   | low         | consistency items                                                                                              | Wave 1 |
| H1   | medium-low  | support-session audit write is swallowed                                                                       | Wave 1 |
| IP-1 | high        | one change set for the client IP chain (F1, M2, N2, D5)                                                        | Wave 1 |
| F1   | high        | API key IP allow-list can be bypassed with `X-Forwarded-For`                                                   | Wave 1 |
| M2   | medium      | client IP and `trust proxy` are not pinned per environment                                                     | Wave 1 |
| N2   | medium-high | the backend never learns the real client IP                                                                    | Wave 1 |
| D5   | low-medium  | SCIM IP allow-list                                                                                             | Wave 1 |
| B1   | high        | impersonation "stop" does not revoke the token                                                                 | Wave 1 |
| B2   | medium      | access tokens are not revalidated after suspend / password change / revoke-all                                 | Wave 1 |
| B3   | medium      | `revokeAllUserTokens` can silently do nothing                                                                  | Wave 1 |
| B4   | medium      | two sources of truth for refresh sessions                                                                      | Wave 1 |
| B5   | medium-low  | password hashing runs on the event loop                                                                        | Wave 1 |
| B6   | low         | token hygiene                                                                                                  | Wave 1 |
| N3   | medium      | impersonation handling in the BFF                                                                              | Wave 1 |
| N4   | medium      | the socket token is the full API access token                                                                  | Wave 1 |
| C1   | high        | null-matching hazard in PBAC conditions                                                                        | Wave 1 |
| C2   | medium      | a high-priority allow can override a lower-priority deny                                                       | Wave 1 |
| C3   | medium      | permission cache invalidation uses SCAN                                                                        | Wave 1 |
| C4   | medium      | deny policies with unknown attributes must not silently stop denying                                           | Wave 1 |
| C5   | low         | role-name based checks                                                                                         | Wave 1 |
| C6   | low         | evaluator details                                                                                              | Wave 1 |
| M1   | high        | the production path probably has no nginx in front of the API                                                  | Wave 1 |
| K1   | medium      | Bull Board is an admin console behind one shared Basic Auth password                                           | Wave 1 |
| K2   | medium-low  | `/metrics`, `/docs`, `/internal` and `/health` are mounted before `helmet` and are unauthenticated at app leve | Wave 1 |
| K3   | low         | operational details                                                                                            | Wave 1 |
| R1   | high        | the SES/SNS bounce webhook does not verify signatures                                                          | Wave 1 |
| R11  | medium-high | chat attachments bypass the file safety pipeline                                                               | Wave 1 |
| R14  | low-medium  | WhatsApp OTP can be used for message pumping                                                                   | Wave 1 |
| R4   | medium-low  | public file-share endpoint can be brute-forced and over-downloaded                                             | Wave 1 |
| F2   | medium      | API key scopes are not validated                                                                               | Wave 1 |
| F4   | low-medium  | API key rate limiter and per-request cost                                                                      | Wave 1 |
| F5   | medium      | webhook delivery follows redirects                                                                             | Wave 1 |
| G2   | medium      | regex HTML sanitizer for email templates                                                                       | Wave 1 |
| G3   | low         | search pattern handling                                                                                        | Wave 1 |
| G4   | low         | internal and health endpoints                                                                                  | Wave 1 |
| N1   | medium      | BFF data proxy does not normalize the upstream path                                                            | Wave 1 |
| J1   | high        | timestamps are mostly `timestamp without time zone`                                                            | Wave 2 |
| L1   | medium      | actor column naming (final convention)                                                                         | Wave 2 |
| J7   | medium      | schema and migrations have drifted                                                                             | Wave 2 |
| J2   | medium      | the same fact is stored twice                                                                                  | Wave 2 |
| J5   | medium      | free-text columns that should be constrained                                                                   | Wave 2 |
| J6   | medium      | soft-delete and uniqueness rules are not uniform                                                               | Wave 2 |
| J4   | medium      | index gaps and noise                                                                                           | Wave 2 |
| J8   | low-medium  | columns never read or written by application code (candidates)                                                 | Wave 2 |
| J9   | medium      | missing columns (by table)                                                                                     | Wave 2 |
| I3   | medium-low  | member home address and phone are readable with `members:read`                                                 | Wave 2 |
| I4   | low-medium  | polymorphic owner integrity and lifecycle                                                                      | Wave 2 |
| 2.1  | feature     | new org tables                                                                                                 | Wave 3 |
| 2.2  | feature     | member org model (final)                                                                                       | Wave 3 |
| 2.3  | feature     | CRUD modules                                                                                                   | Wave 3 |
| 3.1  | feature     | `MemberHierarchy` closure table                                                                                | Wave 3 |
| 4.1  | feature     | `EntityAssignment`                                                                                             | Wave 3 |
| 5.1  | feature     | richer `ActorContext`                                                                                          | Wave 3 |
| 5.2  | feature     | new condition operators                                                                                        | Wave 3 |
| 5.3  | feature     | registry and policy templates                                                                                  | Wave 3 |
| 5.4  | medium      | separate create/update permissions and verb standard                                                           | Wave 3 |
| I1   | design      | geo scoping must use soft references, not FKs or joins                                                         | Wave 3 |
| L3   | test        | scenario regression suite                                                                                      | Wave 3 |
| 6    | feature     | roll PBAC out to business modules                                                                              | Wave 4 |
| R5   | medium      | files are tenant-wide and sharing shares the write permission                                                  | Wave 4 |
| H2   | low         | reference integrity and input hygiene in leads                                                                 | Wave 4 |
| H3   | low         | service-level policy checks are conditional                                                                    | Wave 4 |
| 7    | medium      | performance and scale                                                                                          | Wave 5 |
| R7   | medium      | test coverage gaps in security-relevant modules                                                                | Wave 5 |
| R9   | low         | public feature-flag evaluation and plan limits                                                                 | Wave 5 |
| R12  | medium      | chat rate limiting and message fan-out cost                                                                    | Wave 5 |
| R13  | medium      | WhatsApp campaign sending has no pacing, tier, or quota enforcement                                            | Wave 5 |
| R15  | low         | chat authorization details to keep and tighten                                                                 | Wave 5 |
| M3   | medium      | container and runtime hardening                                                                                | Wave 5 |
| M4   | medium      | CI/CD supply chain and release safety                                                                          | Wave 5 |
| M5   | medium      | queue operations                                                                                               | Wave 5 |
| M6   | low-medium  | configuration guards                                                                                           | Wave 5 |
| H5   | low         | audit log hardening                                                                                            | Wave 5 |
| I5   | low         | geo cache and data operations                                                                                  | Wave 5 |
| N5   | medium      | UI permission gating is incomplete and partly wrong for PBAC                                                   | Wave 6 |
| N6   | low-medium  | CSP and header tightening                                                                                      | Wave 6 |
| N7   | low         | operations and CI (same gaps as Task M4)                                                                       | Wave 6 |
| R8   | low         | frontend defects found by the pattern scan                                                                     | Wave 6 |
| 8    | feature     | frontend features and permission layer                                                                         | Wave 6 |
| 9    | medium      | documentation and conventions                                                                                  | Wave 7 |
| R10  | low         | tenant-side modules reviewed lightly                                                                           | Wave 7 |

## Wave 1: security (stop-the-bleeding)

#### 1A. Identity and SSO

### Task D1 (critical): unverified SSO domain claims allow cross-tenant account takeover

- `sso.service.ts` `completeSsoLoginAndHandoff`: after the IdP assertion, it checks only that the email domain is in `config.allowedDomains`, then does `authRepo.findByEmail(email)` (a **global** lookup) and issues a handoff session for that user.
- `allowedDomains` is free text set by the tenant admin (`sso.dto.ts`, `tenant-sso.ts`); there is **no domain ownership verification** (DNS TXT exists only for branding custom domains), and `findActiveConfigByDomain` uses `.limit(1)` with no uniqueness, so two tenants can claim the same domain.
- Attack: a malicious tenant admin configures their own SAML/OIDC IdP, claims `victim.com`, asserts `ceo@victim.com`, and receives a session for the real global user, including access to every other tenant that user belongs to, and bypassing the user's password and 2FA.
- Fix (all required):
  1. New table `TenantSsoDomain(tenantId, domain, verificationToken, verifiedAt)`; verify by DNS TXT (reuse the logic in `tenants-branding.service.ts` ~line 354/434). Only **verified** domains are usable for login.
  2. Partial unique index on `domain` where `verifiedAt IS NOT NULL` (one tenant owns a domain). Block free-mail domains (gmail.com, outlook.com, yahoo.com, ...) unless platform staff approve.
  3. Login rule: an existing user may sign in through tenant T's SSO only if (a) the email domain is **verified for T**, and (b) the user is already a member of T, or the user is brand new (created by this login via JIT). An existing user with memberships only in other tenants is **not** auto-linked; they must first accept an invitation to T while logged in. Document this in an ADR.
  4. Never allow SSO login to mint a session for a user whose email domain is verified by a **different** tenant.
  5. Audit `SSO_LOGIN_SUCCESS` with `iss`, `sub`, tenant.
- Tests: tenant B claims tenant A's verified domain -> rejected; unverified domain -> login rejected; existing 2FA user cannot be logged in through an unrelated tenant's IdP.

### Task D2 (high): bind IdP identity to the user; require verified email

- OIDC: `claims.email_verified === false` is rejected, but a **missing** `email_verified` claim is accepted (several IdPs, e.g. Entra ID, omit it or let users edit `email`). Matching is by email only.
- Fix: add `UserSsoIdentity(userId, tenantId, issuer, subject, createdAt)` unique `(tenantId, issuer, subject)`. On first login link by verified-domain email (D1 rules); afterwards match by `(issuer, subject)` only. Require `email_verified === true` unless the config has an explicit, audited `trustUnverifiedEmail` flag. For SAML require signed assertions and `NameID` / attribute stability (store `NameID`).
- Verify in the code: `jwtVerify` options include `issuer` equal to the configured issuer and `audience` equal to the client id.

### Task D3 (medium-high): SSRF gaps in SSO fetches

- `jose.createRemoteJWKSet(new URL(discovery.jwks_uri))` makes its own outbound request and **bypasses `assertSafeUrl`/`safeFetch`**. `jwks_uri` comes from a discovery document at a tenant-admin-supplied URL, so a tenant admin can point it at internal addresses. `[VERIFY FIRST]` also confirm the token endpoint call and any userinfo call use `safeFetch`.
- `assertSafeUrl` resolves DNS, then `fetch` resolves again (DNS rebinding TOCTOU).
- Two divergent SSRF implementations exist: `src/modules/sso/sso.security.ts` and `src/lib/ssrf.ts`. Missing ranges in the SSO one: 100.64.0.0/10 (CGNAT), 192.0.0.0/24, 198.18.0.0/15, 192.0.2.0/24 etc.; IPv6 transition forms.
- Fix: one shared `safeFetch` in `lib/ssrf.ts` using an `undici` `Agent` with a custom `connect.lookup` that validates and **pins** the resolved IP; set response size limit and timeouts; use `jose.createRemoteJWKSet(url, { [customFetch]: safeFetch })` (or fetch the JWKS yourself with `safeFetch` and use `createLocalJWKSet`, cached per config for 10 minutes; today a new remote set is created on every callback). Delete `sso.security.ts` SSRF code and import the shared one. Unit test with a rebinding DNS stub.

### Task D4 (medium): tenant-scoped actions have global side effects

- SCIM deprovision (`scim.service.ts` `revokeUserSessions`) and member removal (`tenants-members.service.ts` ~458, ~521) call `revokeAllUserTokens(userId)`, which logs the user out of **every** tenant. SCIM `updateUser` / PATCH call `scimRepo.updateUserDisplayName(userId, ...)`, which edits the **global** user profile from one tenant's SCIM token.
- Fix: removing a user from tenant T should disconnect sockets for T, bump `TenantMember.tokenVersion`, and clear T-scoped caches only; confirm `tokenVersion` is checked in `resolveTenantContext` (it is incremented in SCIM, but no read side was found; `[VERIFY FIRST]`). Global token revocation only for global events (password reset, user suspend). SCIM must update only membership attributes (status, externalId, roles) for existing global users; profile fields only for users created by that tenant's SCIM / JIT and not yet linked elsewhere. Verify `GET/PUT/PATCH/DELETE /Users/:id` first checks the target is a member of the token's tenant.
- Tests: user in tenants A and B, deprovision in A -> session in B still valid; SCIM from A cannot rename a user who also belongs to B.

### Task D6 (low): JIT provisioning robustness

- Default role assignment uses `.catch(() => {})`, so a failed insert leaves an ACTIVE member with no role and no log. Do user + membership + role in one transaction, and log/raise on failure.

### Task D7 (low): invitations, confirm accept flow

- Good: random 32-byte token stored hashed, 48 h expiry, single-use, caller cannot invite above their own permissions, owner-only OWNER grants.
- `[VERIFY FIRST]` in the accept path (`invitations.service.ts` ~line 268+): the authenticated user's email must equal the invitation email (or accepting user must prove control of it via verified email), the token is consumed atomically (`UPDATE ... WHERE status='PENDING' RETURNING`), and the accept endpoint is rate-limited.

#### 1B. Tenant isolation (do in this order: prerequisites H4, I2, F3, then 1.5, 1.1, 1.2)

### Task H4 (medium): privacy sweeps and retention need the system DB context

- `privacy.service.ts` retention sweep and erasure run through the global `db` (`db.delete(webhookDeliveries)`, `notifications`, `emailMessages`, `anonymizeUser`). After Task 1.1 (strict RLS) these statements return/affect zero rows unless they run through the audited `runAsSystem` / platform-role path. Update them and add a test: sweep deletes expired rows for tenants A and B.
- `[VERIFY FIRST]` erasure coverage: S3 objects (files and versions), chat messages, WhatsApp messages/contacts, search indexes, caches, email logs, and audit PII (the redactor and the 0042 immutability triggers mean audit rows must be pseudonymized by design, not updated). Document backup retention and how erased users are handled on restore.
- Good: 14-day account cooling period, 30-day tenant closure grace, legal-hold aware sweep (`skippedUnderHold`), platform permissions (`LEGAL_HOLD_READ`, `PRIVACY_MANAGE`) on the admin routes.

### Task I2 (medium): personal addresses conflict with strict RLS

- `Address` is listed in `TENANT_TABLES` with `tenantColumn: 'tenantId'`, but personal addresses (`ownerType = 'USER'`) have `tenantId IS NULL` and the `/addresses/me` routes run with only `requireAuth` (no tenant context, no `resolveTenantContext`). With a strict policy (`"tenantId" = app.tenant_id`) those rows become invisible and inserts fail; today it works only because policies are fail-open or RLS is not enforced.
- Fix (preferred): split the table. `UserAddress` in the **primary** DB (no `tenantId`, excluded from `TENANT_TABLES`, RLS `"userId" = current_setting('app.user_id')`), and `TenantAddress` (tenantId NOT NULL) for `TENANT` / `MEMBER` owners in the tenant DB. The repository already routes USER addresses to `primaryDbHandle()` and tenant/member addresses to `tenantDb()`, so the split matches existing behavior. Migrate with backfill and keep one service API.
- Alternative: keep one table and add a second policy allowing `"tenantId" IS NULL AND "ownerType" = 'USER' AND "ownerId" = current_setting('app.user_id')::uuid`; set `app.user_id` in the `/me` request transaction.

### Task F3 (medium): public API runs outside the tenant DB context

- `public-api.routes.ts` uses only `requireApiKey`; it sets `req.tenant` but never enters the RLS tenant transaction (`resolveTenantContext` / `requireTenant` are not in the chain). Isolation therefore relies on `tenantId` filters in repositories only, and after Task 1.1/1.2 (RLS fail-closed) these routes would return zero rows.
- Fix: after `requireApiKey`, run the same `withRlsContext` helper from Task 1.5. Add a test that a key for tenant A cannot read tenant B files/members even if a repository filter is removed.
- Also: `/members` returns `findTenantMembers(tenantId)`; `[VERIFY FIRST]` the response shape and strip PII fields not covered by the `members:read` scope. `requireApiKey` accepts only `tenant.status === 'ACTIVE'`; support and other flows also allow `TRIALING`. Decide and align.

### Task 1.5 (high): stop wrapping the whole HTTP request in one DB transaction

- Where: `resolveTenantContext` and `requireTenant` in `src/middleware/tenant.ts` (the RLS block is duplicated in both).
- Problem: `req.db.transaction(...)` stays open until `res` emits `finish`/`close`. Consequences:
  1. A pooled connection is held for the full request, including S3, SES, Redis, and external API time. With `DB_POOL_MAX` default 10, ten slow requests exhaust the pool; enabling RLS globally would make this the main scalability limit.
  2. The transaction commits when the response finishes, so the client can receive success before commit (read-after-write race), and a commit failure after the response was sent is invisible to the client.
  3. Errors handled by Express error middleware do not throw inside the transaction callback, so partial writes from a failed request can still be committed.
- Fix (pick one, document in an ADR):
  - **A (preferred):** keep `req.db` as a plain handle and make the tenant context apply per unit of work: `tenantDb()` returns a wrapper whose first query opens a short transaction (`SET LOCAL ROLE`, `set_config(..., true)`), and services use `withTenantTransaction` for multi-statement writes.
  - **B:** wrap only the controller -> service call (not middleware chain, not response streaming) in a transaction, and roll back on any thrown `AppError` or status >= 500.
- Extract one `withRlsContext(req, res, next)` helper and delete the duplicate block.
- Tests: handler that returns 500 after a write leaves no row; 20 concurrent slow requests do not starve a pool of 10; response is sent after commit.

### Task 1.1 (high): re-apply the strict RLS generator to every tenant table

The repository already has a strict, fail-closed generator (`generateTenantRlsDdl` in `src/db/tenancy/rls.ts`, `FORCE ROW LEVEL SECURITY`, roles `tenant_app_role` / `app_runtime` / `app_platform_role`, platform bypass policy). Do not invent a new bypass setting. Use it everywhere.

- **Prerequisites (do first, each its own PR):** Task H4 (privacy sweeps and retention through the audited system context), Task I2 (split `Address` so personal addresses do not need a tenant), Task F3 (public API requests enter the tenant context), Task 1.5 (short transactions). Also list every other code path that queries tenant tables without a tenant context (workers, cron, auth/login, SCIM, webhooks, seeds) and move it to the audited `runAsSystem(reason, fn)` / platform-role path.
- Current state: migration `0038` is strict, but the latest policy on these 12 tables is still the old fail-open form (`... OR app.tenant_id IS NULL`): `Subscription`, `SubscriptionEvent`, `Invoice` (0016); `FileFolder`, `FileShare`, `FileVersion` (0051); `EmailTemplateVersion`, `EmailMessage`, `EmailSuppression` (0052); `ApiKey`, `WebhookEndpoint`, `WebhookDelivery` (0053). A further 28 tables in `TENANT_TABLES` have no policy in any `drizzle/*.sql`: `ActivityFeed`, `Chat*` (6), `OnboardingProgress`, `ReportDefinition`, `ReportRun`, `SupportTicket`, `SupportTicketMessage`, `TenantSecurityPolicy`, `TenantSetting`, `UsageDaily`, `UsageEvent`, `WhatsApp*` (12). `applyTenantRlsPolicies` exists but only the dedicated-DB flows call it. Confirm on the shared DB first: `SELECT tablename, policyname, qual FROM pg_policies WHERE schemaname='public' ORDER BY tablename;`.
- **Do:** add a custom migration that calls `generateFleetRlsMigrationSql()` (`rls-migration-helper.ts`) so migrations, not a side script, own RLS for the shared DB. `AppRole` is the only table that may expose `tenantId IS NULL` rows (system roles). Add a CI test: every table in `TENANT_TABLES` has a strict policy in `pg_policies`.
- **Acceptance:** as `tenant_app_role` with no `app.tenant_id`, `SELECT count(*)` on every tenant table returns 0; with tenant A set, tenant B rows are invisible and an insert with tenant B's id fails (`WITH CHECK`); all existing tests pass.
- **Rollout:** behind `RLS_FAIL_CLOSED` default `false`, enable on staging, then production, then remove the flag.

### Task 1.2 (high): RLS must not depend on a pilot flag

- Today `RLS_ENFORCEMENT_PILOT` defaults to `false` and `isRlsPilotEnabled` also honors request headers `x-rls-pilot` / `x-enforce-rls`. With the flag off, shared-mode requests run on the normal pool role and RLS is not in effect.
- Change: default-on in production for `databaseMode = 'shared'`; ignore the headers outside non-production; keep the per-tenant `metadata.enforceRls=false` only as an audited kill switch.
- Do this **after** Task 1.5 (otherwise the pool is exhausted) and Task 1.1.
- **Acceptance:** a request without any pilot header still sets `app.tenant_id`; the headers have no effect in production mode.

### Task 1.3 (medium): Tenant column integrity

- **Do:**
  1. Write a script `src/scripts/audit-tenant-columns.ts` that lists every table with a `tenantId` column that is nullable, has no RLS policy, or has no index starting with `tenantId`. Print a report; commit the report to `docs/`.
  2. Fix `TenantMemberRole.tenantId`: backfill from `TenantMember.tenantId`, then `NOT NULL`.
  3. For child tables that reference tenant-owned parents (member roles, group members, role policies), add a DB-level consistency guarantee: composite unique `(id, tenantId)` on the parent and composite FK `(parentId, tenantId)` on the child, or a CHECK trigger. Start with: `TenantMemberRole`, `RolePolicy`, `GroupPolicy`, `UserGroup` members.
- **Acceptance:** an integration test cannot create a `TenantMemberRole` linking a member of tenant A to a role of tenant B.

### Task 1.4 (medium): PBAC must not be forgettable

- **Files:** `src/modules/pbac/pbac.middleware.ts`, `pbac.service.ts`.
- **Do:** Add a helper `applyPolicyScope({ req, resource, action, columns })` that returns `{ clause, denyAll }` and is the single way services scope list queries. Make `requirePolicy` for list routes attach `req.policyScopeRequired = true`; add a response-time guard (dev/test only) that throws if a handler with `policyScopeRequired` finishes without `applyPolicyScope` having been called.
- **Acceptance:** a test registers a list route with `requirePolicy` and a service that skips scoping; test fails loudly.

### Task R6 (low-medium): repository mutations by id only (defense in depth)

- A scan of every `*.repository.ts` found functions on tenant tables that never mention `tenantId`. Most are inserts (the tenant is inside the payload) or user-scoped (`notifications` filter by `recipientUserId`). The real by-id candidates: `tenants.updateTenantMemberStatus`, `updateTenantMemberMetadata`, `rbac.removeRoleFromMember`, `addresses.softDeleteAddress`, `groups.findExistingMemberIds` / `findGroupMemberUserIds`, `files.findAll` (no tenant filter at all; check whether it is used), `files.incrementShareDownloadCount`, `developers.updateApiKeyUsage`, `billing` by-id updates (called from provider webhooks, acceptable if the id came from a verified event).
- Today the services check tenant ownership first (for example `updateTenantMemberStatus` compares `member.tenantId`), so these are not exploitable now, but they depend on every future caller doing the same and on RLS (which is not enforced by default, Task 1.2).
- Fix: tenant-table repository functions take `tenantId` and include it in the `WHERE` (also removes the check-then-act gap); add a lint/CI rule (custom ESLint rule or a script) that fails when a function on a table listed in `TENANT_TABLES` lacks `tenantId` and is not on an explicit allow-list (webhook/system paths). Delete or fix `files.findAll`.

### Task 1.6 (medium): SSO enforcement grace period bug

- `tenant.ts` uses `ssoConfig.updatedAt` as "enforced at". Any edit to the SSO config (even renaming it) restarts the 24h grace window during which password logins are accepted again.
- Fix: add `enforcedAt timestamptz` to the SSO config table, set only when `enforceSso` flips false -> true; use it in the middleware. Backfill with current `updatedAt` for existing enforced configs. Test: editing config after the grace period does not reopen password login.

### Task 1.7 (medium): per-request overhead in `resolveTenantContext`

- Per request it runs: tenant lookup (id then slug), member lookup, SSO config lookup, Redis maintenance get, and `resolveUserPermissions` (already cached 5 min). Add short-TTL Redis cache (30-60 s) with explicit invalidation for tenant, member status, and SSO config. Measure p95 before/after.
- Tenant routes should require an explicit tenant: replace the silent "exactly one tenant -> auto-pick" fallback (and the swallowed `catch {}`) with an explicit 400 `TENANT_REQUIRED`, or document and test the fallback. Behavior currently changes the moment a user joins a second tenant.
- Replace `(tenant as any)` casts with a typed `TenantRecord`.

#### 1C. Platform staff and support access

### Task E1 (high): support-session "four-eyes" and tenant consent are self-asserted

- `platform-support.service.ts` `startSupportSession`: for `FULL` / `FULL_ADMIN` scope the gate is `!data.tenantConsent && !data.approvedByStaffId`. Both come from the **request body**: a staff member can send `tenantConsent: true` or any string as `approvedByStaffId`. Nothing verifies that consent exists, that the approver is a different person, has the permission, or approved this request.
- By contrast `platform-db-ops.service.ts` correctly checks "approver cannot be the same staff member as requester" (~line 556); reuse that pattern.
- Fix:
  1. New table `SupportAccessApproval(id, tenantId, requestedByStaffId, scope, mode, targetMemberId, kind ('TENANT_CONSENT'|'STAFF'), approvedBy (memberId or staffId), approvedAt, expiresAt, consumedAt, requestId)`.
  2. Tenant consent: email/in-app approval by a tenant OWNER (single-use signed link, 15 min), recorded with the approver's member id. Staff approval: a second staff member with `tenant_support:approve` calls an authenticated endpoint; `approverId != actorId` enforced in the service.
  3. Remove `tenantConsent` and `approvedByStaffId` as client inputs from `StartSupportSessionDto`; `startSupportSession` takes an `approvalId`, checks it matches (staff, tenant, scope, mode), is unexpired and unconsumed, and consumes it atomically.
  4. SUPER_ADMIN may bypass approval only with a mandatory reason, and every bypass triggers a platform alert (email/Slack) and an audit entry. Require at least two active SUPER_ADMINs.
- Tests: forged `tenantConsent` rejected; self-approval rejected; expired / reused approval rejected; approval for tenant A not usable for tenant B.

### Task E2 (high): platform staff login hardening

- `platform-staff.service.ts` `loginStaff`: 2FA is **optional**; if `twoFactorEnabledAt` is empty, a password alone yields an 8 h token with full staff permissions. There is no failed-attempt counter or lockout (the customer login has one), and `router.post('/auth/login', ...)` in `platform.routes.ts` has no route-level rate limiter (`routes.ts` mounts it with none). `[VERIFY FIRST]` whether a global limiter in `app.ts` covers it.
- Fix: (a) enforce 2FA for all staff: if not enrolled, issue only a short-lived `ENROLL_2FA` token that can call the enrollment endpoints and nothing else; (b) add lockout with exponential backoff (copy customer logic) and a `platformAuthLimiter` (`failClosed`, per IP + per email); (c) alert on login from new IP/device; (d) optional IP allow-list for staff roles.

### Task R2 (high): staff password reset has no authorization guard and returns the new password

- `resetStaffPassword` (`platform-staff.service.ts`, `POST /platform/staff/:id/reset-password`, permission `STAFF_UPDATE`) updates the password of **any** staff member, including a SUPER_ADMIN or the caller's superiors, with no role-rank check. When no password is supplied it generates `randomUUID().slice(0, 12)` and **returns it in the HTTP response**. It does not revoke existing sessions/tokens, does not reset 2FA, and does not force a password change. A staff member holding only `STAFF_UPDATE` can therefore take over the most privileged account (completely if that account has no 2FA, see Task E2).
- Fix: apply the same guards as `suspendStaff` (only SUPER_ADMIN may reset a SUPER_ADMIN; the actor's role must outrank or equal the target's permissions; no self-service through this endpoint); never return a password: create a single-use, time-limited reset token and send it to the staff member's e-mail; set `mustChangePassword`; revoke all staff sessions (`StaffSession`, Task E4) and `tokensValidAfter`; require a fresh 2FA step-up from the actor for this action; audit with actor, target and reason.
- Tests: non-super-admin cannot reset a super-admin; response never contains a password; old tokens stop working after a reset.

### Task R3 (medium): platform role assignment can launder permissions

- `createStaff`, `inviteStaff` and `updateStaff` only block assigning the `SUPER_ADMIN` role by non-super-admins. A staff member with `STAFF_CREATE` or `STAFF_UPDATE` can still assign **any other platform role**, including roles carrying permissions the actor does not hold (for example `DATABASE_OPERATE`, `TENANTS_DELETE`, `LEGAL_HOLD_MANAGE`), for example to a second account they control.
- Fix: the same "grantability" rule that tenant roles already use (Task C5): the actor may assign a role only if the actor holds every permission in it (SUPER_ADMIN excepted and still audited). Apply to staff group role attachment (`/groups/:groupId/roles`, `/policies`) and to `PATCH /roles/:id` (cannot add permissions you do not hold).
- Tests: actor with a limited role cannot assign a stronger role, invite a staff member with it, or attach it to a group.

### Task E3 (medium): support tokens are accepted as full staff identity on platform routes

- `requirePlatformAuth` falls back to `verifySupportToken(token)` and sets `req.staff` with the staff member's **full** platform permissions, `isSupportSession = true`. It does **not** call `loadActiveSupportAccess`, so (a) a support token ignores the session's `scope` (READ_ONLY / ASSIST) and (b) a session that was ended or revoked still works on platform routes until the token expires (up to 120 min).
- Fix: platform routes accept only `STAFF` tokens; remove the support-token fallback. If some platform route must accept support sessions, validate with `loadActiveSupportAccess` and intersect permissions with the scope preset.

### Task E4 (medium): staff tokens are 8 h, stateless, and not revoked on logout

- `logout` only clears the cookie. A stolen token stays valid for 8 h; password change / 2FA reset / "sign out everywhere" do not invalidate it. (Good: status and permissions are re-read from the DB on every request, so deactivation and role changes apply immediately.)
- Fix: 15-30 min access token plus refresh, or a `StaffSession(jti, staffId, expiresAt, revokedAt)` table; revoke on logout, password change, 2FA change, and deactivation; add `tokensValidAfter` check like Task B2.

### Task E5 (medium-low): TOTP codes are replayable

- `platform-2fa.service.ts` validates with `window: 1` and no used-code tracking was found; `[VERIFY FIRST]` the same in `auth/two-factor.service.ts` (a code search can miss differently named tracking). Fix: store the last accepted time-step per account (`SET totp:used:{accountId}:{step} 1 EX 90 NX`); reject if the key exists. Keep the existing attempt cap.

### Task E6 (low): consistency items

- The Owner-targeting guard in `startSupportSession` compares role **names** upper-cased; apply the same "use immutable role codes" check as Task C5.
- `requirePlatformPermission` bypasses on `roleKey === 'SUPER_ADMIN'` read from the DB. Fine, but log every request authorized only by the SUPER_ADMIN bypass for sensitive permissions (impersonate, db-ops, staff management).

### Task H1 (medium-low): support-session audit write is swallowed

- `pbac.middleware.ts`, support-session branch: `platformRepo.logPlatformAction(...).catch(() => {})`, then `next()`. If the audit write fails, a privileged support access proceeds with no record.
- Fix: for support sessions and SUPER_ADMIN bypasses, fail closed (deny with 503 `AUDIT_UNAVAILABLE`) or write through the durable outbox used by `audit.service` (`outbox.repository.ts`) and alert on repeated failures. Also write an audit entry (not only a log) for the tenant OWNER bypass on write actions.

#### 1D. Client IP chain

### Task IP-1 (high): one change set for the client IP chain (F1, M2, N2, D5)

These four findings share one root cause (the backend never reliably knows the real client IP); implement them together:

1. Backend: one `getClientIp(req)` helper used by login events, lockout, rate limiters, API-key and SCIM allow-lists. It uses `req.ip` only, with `TRUST_PROXY` set to the exact hop count in each task definition.
2. BFF (`forwardedHeaders`): compute the client IP from the trusted edge header and send it as `x-client-ip` together with `x-bff-secret`; stop forwarding the browser's raw `x-forwarded-for`. The backend trusts `x-client-ip` only on requests with a valid BFF secret.
3. nginx (if used): `realip` module (`set_real_ip_from`, `real_ip_header`, `real_ip_recursive on`) or overwrite `X-Forwarded-For` with `$remote_addr` when nginx is the edge.
4. Allow-lists parse entries with `ipaddr.js` and support CIDR and IPv6.
5. Tests: a forged `X-Forwarded-For` from a browser or API client changes neither the recorded IP, the limiter bucket, nor allow-list matching; two different clients no longer share one rate-limit bucket.
   Details per finding follow.

### Task F1 (high): API key IP allow-list can be bypassed with `X-Forwarded-For`

- `api-key.ts`: `clientIp = req.headers['x-forwarded-for'].split(',')[0] || req.ip`. The left-most XFF entry is supplied by the caller, so any holder of a stolen key can send `X-Forwarded-For: <allowed IP>` and pass the allow-list. Matching is exact-string only (no CIDR, no IPv6 normalization).
- Fix: use `req.ip` only, with Express `trust proxy` set to the exact number of proxy hops (ALB / CloudFront); never read XFF directly. Parse allow-list entries with `ipaddr.js` and support CIDR. Share one `getClientIp(req)` helper with SCIM (Task D5) and login events.
- Tests: key with allow-list rejects a request that spoofs XFF; CIDR match; IPv6.

### Task M2 (medium): client IP and `trust proxy` are not pinned per environment

- `TRUST_PROXY` defaults to `1` and the task definitions do not set it. Behind CloudFront + ALB (two hops) `req.ip` becomes the infrastructure IP, so `globalLimiter` (300/min) and `authLimiter` (10/min) would share **one bucket for all users**: one noisy client can lock everyone out of login. With too many trusted hops it becomes spoofable through `X-Forwarded-For` (same root cause as Task F1).
- `nginx.conf` uses `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for` (appends to whatever the client sent) and has no `set_real_ip_from` / `real_ip_header`, so `limit_req_zone $binary_remote_addr` also keys on the load balancer address when nginx is behind one.
- Fix: set `TRUST_PROXY` explicitly in each task definition to the real hop count; add an integration test that sends a forged `X-Forwarded-For` and asserts the limiter and `req.ip` ignore it; in nginx use the `realip` module with the load balancer CIDR (`set_real_ip_from`, `real_ip_header X-Forwarded-For`, `real_ip_recursive on`) or overwrite the header with `$remote_addr` when nginx is the edge. Use one `getClientIp(req)` helper everywhere (F1, D5, login events).

### Task N2 (medium-high): the backend never learns the real client IP

- `forwardedHeaders()` passes the browser's `x-forwarded-for` through unchanged and the BFF adds nothing. The backend therefore sees either the BFF's IP (so every web user shares the per-IP rate limits, including the 10/min login limiter) or, if the backend trusts `X-Forwarded-For`, an IP the client can forge. Login events, lockout, API-key and SCIM allow-lists and audit logs all inherit this.
- Fix: the BFF computes the client IP once from the trusted edge header (CloudFront/ALB value, using the correct hop count) and sends it in `x-client-ip` together with the existing `x-bff-secret`. The backend trusts `x-client-ip` **only** on requests that carry a valid BFF secret (it already validates this secret for `x-tenant-id`), and ignores it otherwise. Replace `x-forwarded-for` forwarding with this. Test: forged `X-Forwarded-For` from a browser does not change the IP the backend records.

### Task D5 (low-medium): SCIM IP allow-list

- `scim.middleware.ts`: `clientIp = req.ip.replace(/^.*:/, '')` turns an IPv6 address like `2001:db8::1` into `1`, and matching is exact string only (no CIDR). Use `ipaddr.js`, normalize IPv4-mapped IPv6, support CIDR, and confirm Express `trust proxy` is configured so `req.ip` is the real client address.

#### 1E. Authentication, sessions, impersonation

### Task B1 (high): impersonation "stop" does not revoke the token

- `auth.service.ts` writes `auth:impersonation:{sessionId}` (line ~776) and `stopImpersonation` deletes it, but **nothing ever reads the key** (grep shows only those two references). `requireAuth` only verifies the JWT, so a stopped (or admin-revoked) impersonation token stays valid until it expires (default 30 min).
- Fix: in `requireAuth`, when `payload.impersonated` is true, require `redis.exists('auth:impersonation:' + sessionId)`; otherwise 401 `IMPERSONATION_ENDED`. Fail closed if Redis is unavailable for impersonated tokens. Also re-check on each request (cached 30 s) that the impersonator is still allowed and the target is still `ACTIVE`.
- Tests: start -> request ok -> stop -> same token returns 401; Redis key TTL equals token TTL.

### Task B2 (medium): access tokens are not revalidated after suspend / password change / revoke-all

- `requireAuth` is stateless. `SUSPENDED` / `DEACTIVATED` and password reset only revoke refresh tokens; an existing access token keeps working until `JWT_ACCESS_TTL` (15 min).
- Fix: keep `user:tokensValidAfter:{userId}` (epoch seconds) in Redis, set by `revokeAllUserTokens`, suspend, deactivate, password change, member removal. In `requireAuth` reject tokens with `iat < tokensValidAfter` (one cached Redis GET). TTL = access TTL + buffer.
- Tests: suspend user -> existing access token rejected within one request.

### Task B3 (medium): `revokeAllUserTokens` can silently do nothing

- `tokens.ts`: scans `rt:{userId}:*` with `scanStream`, hard-codes the `rt:` prefix instead of `REDIS_PREFIXES.REFRESH_TOKEN`, and swallows all errors. `scanStream` only scans one node (misses keys on Redis Cluster / ElastiCache cluster mode). Callers: password reset, suspend, SCIM deprovision, member removal.
- Fix: maintain a per-user set `rtset:{userId}` of active jtis (add on issue, remove on consume/revoke) so revoke is O(n) without SCAN; use the constant; on failure, log at error level and enqueue a retry job instead of ignoring. Combine with B2 so correctness does not depend on the scan.

### Task B4 (medium): two sources of truth for refresh sessions

- DB `Session` rows (family id, rotation, reuse detection via `revokeSessionFamily`, lines ~276-312 of `auth.service.ts`) **and** Redis `rt:` keys (`tokens.ts`). Reuse detection exists (good), but state can diverge (Redis flush/eviction logs everyone out; DB says active).
- Fix: make DB `Session` the source of truth; Redis only as a short cache. Add a test that Redis flush does not break valid sessions (or documents the intended behavior). Confirm Redis `maxmemory-policy` is `noeviction` or that refresh keys are not evictable.

### Task B5 (medium-low): password hashing runs on the event loop

- `bcryptjs` (pure JS), cost 12, plus a dummy compare on unknown email and on locked accounts. Each op blocks the Node event loop ~150-300 ms; a login burst stalls every request on that instance.
- Fix: switch to native `bcrypt` or `argon2` (runs on libuv thread pool), keep timing parity, add transparent rehash-on-login for existing hashes. Load test login at 50 rps before/after.

### Task B6 (low): token hygiene

- Add `iss` and verify it; add `aud` to refresh tokens; replace `(payload as any).authMethod` with typed payload; `optionalAuth` must populate `authMethod` / impersonation fields the same way as `requireAuth` (or be documented as never used for authorization).
- Backend accepts the access token from either `Authorization` or cookie and has no CSRF check of its own (CSRF is handled in the Next.js BFF; cookies are `SameSite=Lax`). If the API is ever exposed directly to browsers, add an `Origin` allow-list check for cookie-authenticated unsafe methods.

### Task N3 (medium): impersonation handling in the BFF

- `handleImpersonateRequest` replaces a missing or short `reason` with the fixed text "Administrative support and investigation", and an invalid `durationMinutes` with 30, instead of rejecting the request. That defeats the backend rule that a reason is mandatory and degrades the audit trail (relates to Task E1). Return 400 for missing/short reason and out-of-range duration.
- The admin's real token (platform staff or user access token) is parked in the `impersonator_token` cookie (httpOnly, `path=/`, 1 h) in the same browser while the impersonated session is active. Prefer storing it server-side (Redis keyed by the impersonation session id, with the same TTL as the session) and keep only an opaque id in the cookie.
- Stopping impersonation must also call the backend to end the session so the impersonation token stops working (Task B1); today the BFF clears cookies, but the token itself stays valid until it expires.

### Task N4 (medium): the socket token is the full API access token

- `GET /api/auth/socket-token` returns the user's real access token (or support/impersonation token) to page JavaScript so Socket.IO can connect straight to the backend. The code comment documents this trade-off, but any XSS can then call the whole API with that token for up to 15 minutes.
- Fix: add a backend endpoint that mints a **socket ticket**: a JWT with `typ: 'SOCKET'`, audience `socket`, 60 s lifetime, bound to user + tenant + session id, accepted only by the Socket.IO handshake and rejected by HTTP routes. The BFF route calls it and returns only the ticket. The existing access monitor in `sockets/lifecycle.ts` keeps validating the underlying session.

#### 1F. Authorization engine correctness

### Task C1 (high): null-matching hazard in PBAC conditions

- `pbac.evaluator.ts`: `resolveDynamicValue` returns `undefined` when an `actor.*` / `env.*` reference cannot be resolved, then `$eq` treats an undefined/null target as "actual is null/undefined". Example: policy `resource.departmentId $eq actor.departmentId`: a member **without** a department matches every resource **without** a department. `$nin` with a non-array target returns `true`, so an allow policy like `resource.status $nin actor.blockedStatuses` grants access when the actor attribute is missing. `$ne` has the same shape.
- Fix (evaluator **and** compiler, keep parity): if a dynamic reference (`actor.` / `env.`) resolves to `null`/`undefined`, the condition evaluates to `false` for every operator (including `$ne` and `$nin`). Add explicit `$isNull` / `$isNotNull` operators for intentional null checks. Check `pbac.compiler.ts` `$eq` / `$nin` branches (lines ~79-110) and apply the same rule in SQL.
- Tests: member with no department vs resource with no department -> denied; `$nin` with missing actor list -> denied; explicit `$isNull` works.

### Task C2 (medium): a high-priority allow can override a lower-priority deny

- `evaluatePolicies` walks priority tiers high to low and stops at the first tier with a match; deny beats allow only **within** a tier. A tenant admin can create an allow at priority 100 that overrides a compliance deny at priority 10, and platform policies are not protected.
- Fix: add `Policy.enforced boolean` (or treat platform-scope policies as enforced). Enforced deny always wins regardless of priority. Show the flag in the admin UI and document the semantics in `docs/AUTHORIZATION.md`. Add tests for tier ordering.

### Task C3 (medium): permission cache invalidation uses SCAN

- `cache.delByPrefix` (used for `rbac:perms:{tenantId}:`, `rbac:perms:`, `tenant:modules:`) does `SCAN` over the whole keyspace, scans one node only on Redis Cluster, and on error only logs a warning, so stale permissions can survive silently for up to 5 min. Role/permission/module edits call the global prefix `rbac:perms:` (all tenants).
- Fix: version-stamped keys. Keep `authz:ver:{tenantId}` (and a global `authz:ver:global`) in Redis; cache key `rbac:perms:{tenantId}:{ver}:{userId}`. Invalidation = `INCR` (O(1), cluster safe). Same for PBAC policy caches. Log invalidation failure at error level.
- Tests: change role -> next request sees new permissions; group membership change; policy attach/detach; platform permission edit affects all tenants without a keyspace scan.

### Task C4 (medium): deny policies with unknown attributes must not silently stop denying

- `policies.dto.ts` validates resource and action against `PBAC_REGISTRY` but not the **attribute** names. The compiler fails closed for allow (clause becomes `1 = 0`); `[VERIFY FIRST]` what it does for a **deny** policy with an unknown attribute or operator. If it compiles to false, the deny never applies, which is fail-open.
- Fix: validate attributes and operators per resource at create/update time (reject unknown); in the compiler, an uncompilable **deny** policy must deny everything for that resource/action (and log), never be skipped.

### Task C5 (low): role-name based checks

- `requireTenantRole(name)` (case-insensitive name match, owner passes) is **not used by any route** (grep). Delete it to remove a dormant footgun.
- Role creation is safe: `createCustomTenantRole` rejects a code that collides with a system role (`findRoleByCode` checks tenant and system roles), enforces "caller cannot grant permissions they do not possess", and blocks scope mismatch. `[VERIFY FIRST]`: the grantability check uses `callerPerms.roles.includes('OWNER')`; confirm `getEffectivePermissions().roles` returns immutable system role codes, not editable role names, and that rename (`updateCustomTenantRole`) cannot produce a role that matches `OWNER`.

### Task C6 (low): evaluator details

- `compareValues` parses any string containing `-` as a date; restrict to ISO-8601 with a regex so slugs/ids are compared as strings.
- `resolvePath` walks arbitrary paths on the context object; allow-list roots (`actor`, `resource`, `env`) and reject `__proto__`, `constructor`, `prototype` segments.
- Add the evaluator-vs-compiler parity suite from Task 5.2 now (before adding operators), including the null cases from C1.

#### 1G. Exposed surface and input safety

### Task M1 (high): the production path probably has no nginx in front of the API

- `deploy/task-def-api.json` defines only the `api` container (Fargate, ALB in front). `nginx/nginx.conf` (including `location /metrics { deny all; }`) seems to belong to the docker-compose / free-deployment setup. If so, in production `/metrics`, `/docs`, `/docs/openapi.json`, `/admin/queues` (Basic Auth only) and `/internal/*` are served by the app directly and are reachable through the ALB unless an ALB listener rule blocks them. This raises Task K1/K2 from "medium" to "check immediately".
- Do now: from outside the VPC request `https://<api-host>/metrics`, `/docs`, `/admin/queues`, `/internal/ping` (whatever the internal path is). Block them at the ALB (listener rules returning 403 for these path prefixes on the public listener) **and** add app-level protection as in K1/K2 so safety does not depend on the proxy. Document the real topology (CloudFront? ALB? nginx?) in `docs/`.

### Task K1 (medium): Bull Board is an admin console behind one shared Basic Auth password

- `/admin/queues` is mounted on the public app (`app.use('/admin/queues', basicAuth, bullBoardRouter(...))`) when `BULL_BOARD_PASSWORD` is set. Job payloads (emails, webhook bodies, member imports) are readable and jobs can be retried or deleted from it. A single shared password, no 2FA, no IP restriction, and no audit.
- Fix: do not mount it on the public listener; run it on an internal-only port/host (or behind VPN / ALB rule), require a staff identity (`requirePlatformAuth` + a `queues:manage` permission) instead of Basic Auth, make it read-only by default, and log actions.

### Task K2 (medium-low): `/metrics`, `/docs`, `/internal` and `/health` are mounted before `helmet` and are unauthenticated at app level

- The code comment says nginx denies `/metrics` publicly; the app itself does nothing, so a direct hit on the ALB/service port exposes Prometheus data (route names, tenant counts, queue depth). Add a bearer-token check or bind metrics to a separate internal port.
- `/docs` serves Swagger UI with `tryItOutEnabled: true` and `/docs/openapi.json` in every environment, which hands out the full API map. Gate by `NODE_ENV !== 'production'` or require platform staff auth.
- These routes miss `helmet` security headers because `helmet()` is registered after them. Move `helmet()` to the top.

### Task K3 (low): operational details

- `express.json({ verify })` stores `req.rawBody` for **every** JSON request (up to 1 MB each, doubled memory). Keep the raw body only on the webhook routes (Razorpay, WhatsApp, public webhooks) with a path-specific parser.
- `globalLimiter` is the only limiter in front of `/api/v1/platform/auth/login` (answers the open question in Task E2): it is a generic limit, not a login-specific, lockout-aware one. Keep Task E2.
- CORS: `isOriginAllowed` accepts verified custom domains from a Redis set cached for 60 s and silently ignores Redis errors; acceptable, but log the error so a broken cache is visible.

### Task R1 (high): the SES/SNS bounce webhook does not verify signatures

- `POST /email-templates/webhook/bounce` is public (declared before `requireAuth`). `verifyBounceWebhookAuth` (`email-templates.service.ts`, ~lines 473-535) accepts a request when (a) a shared secret header matches `EMAIL_BOUNCE_WEBHOOK_SECRET`, **or** (b) the body has `Type`, `Signature` and a `SigningCertURL` that merely matches the regex `https://sns.<region>.amazonaws.com/`, **or** (c) the body contains any `TopicArn` while no secret is configured. Nothing verifies the SNS signature cryptographically, and both values in (b) and (c) are attacker-supplied.
- Impact: anyone on the internet can POST a forged `Bounce` or `Complaint` notification for any e-mail address; the handler resolves the tenant from the most recent `EmailMessage` sent to that address and adds it to the suppression list, silently stopping that tenant's mail to real recipients. The handler also logs (and for `SubscriptionConfirmation` receives) attacker-controlled `SubscribeURL`s.
- Fix: implement real SNS verification: accept only `SubscriptionConfirmation`/`Notification`; check `TopicArn` against an allow-list from env (mandatory in production); download the signing certificate only from a validated `sns.<region>.amazonaws.com` HTTPS host with the shared `safeFetch` (Task D3), cache it, build the canonical string for `SignatureVersion` 1/2, verify the signature with the certificate's public key, and reject messages older than 15 minutes (`Timestamp`) or already seen (`MessageId` in Redis, TTL 1 hour). Remove branch (c) and make `EMAIL_BOUNCE_WEBHOOK_SECRET` or the SNS allow-list a hard requirement in production (`env.ts`). Never auto-follow `SubscribeURL`; confirm subscriptions manually. Add a per-IP rate limiter.
- Tenant attribution: do not pick the tenant from "latest message to this address across tenants"; use the SES `mail.messageId` (store it on `EmailMessage` when sending) to find the exact message and tenant, and ignore events with no match.
- Tests: forged payload without a valid signature is rejected; valid signed fixture is accepted; replay is rejected; wrong `TopicArn` is rejected.

### Task R11 (medium-high): chat attachments bypass the file safety pipeline

- `presignAttachmentUpload` (`chat.service.ts`) accepts a client-supplied `mimeType` (any string up to 120 characters; no allow-list like `ALLOWED_TYPES` in the Files module) and the DTO has no upper bound for `sizeBytes` (only the service compares it with `S3_MAX_UPLOAD_MB`). No virus-scan step references the `chat/` key prefix, and `getAttachmentDownloadUrl` never checks a scan status, so malware and active content (HTML, SVG, executables) can be distributed through chat.
- `sendMessage` stores the attachment metadata (`filename`, `sizeBytes`, `mimeType`) exactly as the client sent it; it only checks that the key starts with `chat/<scope>/<channelId>/`. The object is not verified to exist, and the metadata is never compared with the real S3 object, so spoofed names, sizes and types are displayed to other users. Any key under the channel prefix can be downloaded by any channel member, even if it was never attached to a message.
- Download URLs take `filename` and `disposition` from the query string (a client can ask for `inline` rendering of an uploaded HTML object).
- Fix: reuse the Files pipeline for chat uploads (content-type allow-list, size from `HEAD`, async scan, `scanStatus` gating, quarantine); at send time `HEAD` every attachment key, derive size and content type server-side, and reject keys that were not created by a presign call (record `{ fileId, key, actor, channelId }` in a short-lived table or sign the key with an HMAC); allow download only for keys attached to a non-deleted message of that channel; force `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff` for non-image types; cap `sizeBytes` in the DTO.
- Tests: disallowed type rejected; unscanned or infected attachment cannot be downloaded; fake key rejected; metadata comes from S3.

### Task R14 (low-medium): WhatsApp OTP can be used for message pumping

- Good: code from `crypto.randomInt`, stored hashed and bound to phone and purpose, `timingSafeEqual`, 5 attempts per challenge, expiry, resend cooldown and an hourly cap per phone.
- Gap: `requestOtp` receives a `_clientIp` argument that is never used (the comment says a per-IP limit exists), so only per-phone limits apply. An attacker can trigger OTP messages to many different phone numbers (cost abuse, spam to victims) from a few IPs. The hourly counter uses `incr` then `expire` (not atomic, Task F4).
- Fix: per-IP and per-tenant limits (using the trusted client IP of Task IP-1), a daily spend/count cap per tenant with alerts, a proof-of-humanity or authenticated step-up for unauthenticated purposes, and atomic counters.

### Task R4 (medium-low): public file-share endpoint can be brute-forced and over-downloaded

- `POST/GET /files/shares/:token` is public. Password-protected shares are checked with `bcrypt.compare` and only the global rate limiter applies, so a share password can be guessed at the global rate, and every attempt costs CPU (the event-loop issue of Task B5). `maxDownloads` is checked with `share.downloadCount >= maxDownloads` and incremented later, so parallel requests can exceed the limit.
- Fix: per-token failure counter in Redis (for example 5 failures lock the token for 15 minutes, returning the same error), a stricter limiter for this route, constant-time generic errors ("not found or expired") for unknown/expired/locked tokens, and an atomic increment (`UPDATE ... SET downloadCount = downloadCount + 1 WHERE id = :id AND (maxDownloads IS NULL OR downloadCount < maxDownloads) RETURNING`) done **before** issuing the URL. Audit share access (IP via Task IP-1, token id, success/failure).
- Tests: lock after N bad passwords; concurrent requests never exceed `maxDownloads`.

### Task F2 (medium): API key scopes are not validated

- `developers.dto.ts`: `scopes: z.array(z.string().trim()).min(1)`; `developers.service.ts` stores `dto.scopes` as-is. Any string is accepted, including `*` (which `requireApiKeyScope` treats as "all scopes"), and the creator's own permissions are not checked.
- Fix: validate each scope against a dedicated `API_KEY_SCOPES` allow-list (a subset of the permission catalog marked `apiKeyAllowed`), reject `*` unless the creator is OWNER, and apply the same grantability rule as role creation (creator must hold every scope). Re-validate on rotation. Add `createdByMemberId` and revoke or flag keys when that member is offboarded `[VERIFY FIRST]` whether this is already done.

### Task F4 (low-medium): API key rate limiter and per-request cost

- `redis.incr` then `redis.expire` (only when count is 1) is not atomic; a crash between the two leaves a counter with no TTL and the key is blocked permanently. Use a Lua script, `SET key 0 EX 60 NX` then `INCR`, or a library limiter.
- Each request does a key lookup and a tenant lookup in Postgres plus a fire-and-forget `updateApiKeyUsage` write. Cache the key record in Redis for 30-60 s (invalidate on revoke/rotate/expiry change), cache tenant status, and throttle the usage write to at most once per minute per key.

### Task F5 (medium): webhook delivery follows redirects

- Good: `assertSafeWebhookUrl` is called at endpoint creation (`developers.service.ts`) **and** inside `webhook.worker.ts` before the request.
- Gap: the worker calls `fetch(url, ...)` without `redirect: 'manual'`, so a validated public URL can answer `302 -> http://169.254.169.254/...` and the worker follows it. The first 500 characters of the response are stored (`responseBodySnippet`) and visible in the delivery log, which makes it an exfiltration channel. DNS rebinding between check and fetch is also possible (same TOCTOU as Task D3).
- Fix: `redirect: 'manual'` and treat any 3xx as a failed delivery (or re-validate each hop); use the shared pinned-IP `safeFetch` from Task D3; do not store response bodies from non-2xx responses, or store only status plus a hash. `[VERIFY FIRST]` that `assertSafeWebhookUrl` enforces `https:` (the DTO uses `z.string().url()`, which accepts `http:`, `ftp:`, `file:`) and rejects userinfo and non-standard ports where required.

### Task G2 (medium): regex HTML sanitizer for email templates

- `email-templates.service.ts` `sanitizeHtmlContent` removes `<script>` blocks and `on*=` attributes with regular expressions, and no sanitizer library is in `package.json`. Regex sanitizers are bypassable: `javascript:` / `data:` URLs in `href`/`src`, `<iframe srcdoc>`, `<svg>`/`<math>` vectors, `<style>` and `@import`, `<meta http-equiv=refresh>`, `<base>`, `<form action>`, entities inside attribute values, and malformed nesting (`<scr<script>ipt>`). Templates are tenant-authored, previewed in the web UI, and sent as email, so the risks are stored XSS in the preview and malicious links.
- Fix: use `sanitize-html` (or DOMPurify with jsdom) with an explicit allow-list of tags/attributes and schemes `http`, `https`, `mailto`, `tel`; sanitize on save **and** at send time; render previews inside an `<iframe sandbox>` (no `allow-scripts`) with a restrictive CSP; keep `escapeHtml` for variable substitution and verify it is applied to every variable in subject and body.
- Tests: OWASP XSS cheat-sheet vectors must come out inert.

### Task G3 (low): search pattern handling

- `search.repository.ts` is correctly tenant-scoped (`tenantMembers.tenantId = :tenantId`) and uses `ilike` over five columns. `[VERIFY FIRST]` that `%` and `_` in user input are escaped, that a minimum query length and result limit exist, and add a `pg_trgm` GIN index (or move to a search engine) before large tenants arrive; five `ilike` OR conditions with a leading wildcard cannot use a B-tree index.

### Task G4 (low): internal and health endpoints

- `internal.routes.ts`: rate limit, security headers, and `x-internal-secret` compared in constant time. Add network-level restriction (security group / private ALB listener / mTLS) so the endpoint is not reachable from the public internet at all, and support secret rotation (accept old + new during a window).
- `health.routes.ts`: `/live` is minimal; `/ready` reports dependency status. `[VERIFY FIRST]` it exposes no versions, hostnames, or error text, and is not publicly reachable if it returns detail.

### Task N1 (medium): BFF data proxy does not normalize the upstream path

- `app/api/proxy/[...path]/route.ts` builds `upstreamPath` from the catch-all segments (`encodeURIComponent` keeps `.` and `..`) and then blocks `/auth/*` and classifies platform routes by **string prefix before** the HTTP client normalizes the URL. A raw `..` segment (for example `/api/proxy/tenants/../auth/login`, sent with a non-browser client using `--path-as-is`) can reach the backend as `/auth/login`, bypassing the rule that auth endpoints (which return tokens in JSON) are never reachable through the proxy. The storage proxy next to it already rejects `.` / `..` segments; the data proxy does not.
- Verify: `curl --path-as-is -i -X POST 'https://<app>/api/proxy/tenants/../auth/login' -H 'content-type: application/json' -H 'origin: https://<app>' -d '{}'`. A 404 `NOT_FOUND` from the BFF means safe; a backend response means exploitable.
- Fix: reject any segment that is empty, `.`, `..`, or contains `/`, `\`, `%`, or control characters; build the URL with `new URL()` and compare `pathname` after normalization before applying the `/auth` and `/platform` checks; use an allow-list of top-level prefixes (`tenants`, `files`, `leads`, ...) instead of a deny-list. Add unit tests for dot-segments and double-encoded input.
- Related, low: the body is fully buffered with `arrayBuffer()` before the size check when `content-length` is missing (chunked requests), so unauthenticated public routes (`/plans`, `/billing`, `/tenants/public/*`) can be used to hold memory; read the stream with a byte cap. Upstream `Set-Cookie` is forwarded as one combined header string (multiple cookies get merged); forward each cookie separately or stop forwarding backend cookies through the data proxy. `x-request-id` from the client is forwarded unchecked; accept only a UUID-shaped value.

## Wave 2: data foundations (before any new feature table)

#### 2A. Column conventions and cleanup

### Task J1 (high): timestamps are mostly `timestamp without time zone`

- Only ~11 of ~288 `timestamp(...)` calls set `withTimezone: true` (the chat schemas use a `ts()` helper that does). The rest are naive timestamps; Drizzle `mode: 'date'` reads them in the process time zone, so a change in server/DB/session TZ shifts values silently, and multi-region deployments (the `Tenant.dataRegion` idea) become unsafe.
- Confirm: `SELECT data_type, count(*) FROM information_schema.columns WHERE table_schema='public' AND data_type LIKE 'timestamp%' GROUP BY 1;`
- Fix: one shared helper `src/db/schema/_columns.ts` (`ts`, `createdAt`, `updatedAt`, `deletedAt`, all `timestamptz(3)`); ESLint rule banning direct `timestamp(` imports in schema files; migrate columns with `ALTER COLUMN ... TYPE timestamptz USING "col" AT TIME ZONE 'UTC'` (small tables) or add-new-column + batched backfill + swap (large tables). Set `SET TIME ZONE 'UTC'` on the connection as a safety net.

### Task L1 (medium): actor column naming (final convention)

- Problem: the same concept has five names today: `createdBy` (Policy, Lead, FileFolder, FileShare, FileVersion, UserGroup), `createdById` (EmailTemplate), `createdByUserId` (ChatChannel, SCIM token), `createdByMemberId` (ApiKey, WebhookEndpoint), `ownerId` (File), and they point at different tables (`Lead.createdBy` and `File.ownerId` reference `User`, `Lead.assignedMemberId` references `TenantMember`). The hierarchy closure table is over **TenantMember** ids, so `resource.createdByMemberId $in actor.teamMemberIds` only works if the column is a member id.
- Convention: `<pastVerb>By<Entity>Id` with suffix `MemberId` (TenantMember), `StaffId` (PlatformStaff) or `UserId` (User). Bare `createdBy`, `updatedBy`, `createdById`, `ownerId` are forbidden.
- Apply the full rename map in `DB_ERD_GUIDE.md` section 1 (about 25 columns across Lead, File, FileFolder, FileShare, FileVersion, Policy, ReportDefinition, TenantAuditPolicy, UserGroup, UserGroupMember, EmailTemplate(+Version), TenantInvitation, tenant_scim_tokens, WhatsApp tables, ActivityFeed, Refund, SubscriptionChange, Session).
- Method per column (expand/contract, one PR per table group): add the new column with a composite FK `(tenantId, <col>) -> TenantMember(tenantId, id)`; backfill from `TenantMember(tenantId, userId)`; dual-write in the repository; switch reads, DTOs, OpenAPI and PBAC registry attribute names (`resource.createdByMemberId`); drop the old column in a later release. For platform-level `Policy` rows add nullable `createdByStaffId` and a CHECK that exactly one of member/staff is set unless the row is system-seeded.
- `WhatsAppConversation.assignedStaffId` currently references **User** while the name suggests PlatformStaff; rename to `assignedMemberId` (verify first which table it really references).
- Add an ESLint/SQL-lint check in CI: no column in a schema file may match `/^(createdBy|updatedBy|createdById|ownerId)$/`, and any column ending in `MemberId` must reference `TenantMember`.
- Tests: for every renamed column, a repository test proving the member id is stamped from the request context, not from the body.

### Task J7 (medium): schema and migrations have drifted

- Composite tenant FKs for chat tables (`FOREIGN KEY ("tenantId", "channelId") ...`) exist only inside hand-written SQL migrations (`0002`-`0004`); in the Drizzle schema `ChatMessage.channelId`, `senderId`, etc. are bare `uuid` columns (the unique `(tenantId, id)` indexes that make the FKs possible are there). The Drizzle snapshot does not know about them, so schema files do not describe the real constraints and `drizzle-kit push`/introspection will show drift. Declare them with `foreignKey({ columns: [t.tenantId, t.channelId], foreignColumns: [chatChannels.tenantId, chatChannels.id] })` and regenerate with `--custom` so the snapshot matches.
- This is the pattern to reuse for Task 1.3 (`TenantMemberRole`, `RolePolicy`, `GroupPolicy`, `UserGroupMember`, `Lead.assignedMemberId`, `Notification.recipientMemberId`, `FileShare`, ...).
- 109 `*Id` columns have no FK. Many are intentional (provider ids, `Address` geo soft refs, polymorphic `entityId`). Real candidates to constrain: `Subscription.scheduledPlanId`, `SubscriptionEvent.subscriptionId/tenantId/fromPlanId/toPlanId`, `TenantMember.managerMemberId`, `offboardedByMemberId`, `reassignedToMemberId`, `Tenant.referredByTenantId`, `File.deletedByMemberId`, `FileFolder.parentId`, `PlatformChat*` and `Chat*` ids (via the composite FKs above), `Session.familyId` (self group id, fine), `AuditLog.supportSessionId`.
- Table names `tenant_sso_configs`, `tenant_scim_tokens`, `tenant_secrets` are snake_case while 100+ tables are PascalCase. Do not rename now; list the exception in `docs/NAMING.md`.
- 3 FKs have no `onDelete` (`TenantLegalHold.placedByStaffId`, `releasedByStaffId`, `TenantInvitation.roleId`): set explicitly (`restrict` / `set null`).

### Task J2 (medium): the same fact is stored twice

| Duplicate                                                                | Where                            | Fix                                                                                                                                               |
| ------------------------------------------------------------------------ | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `timezone`, `locale`, `currency`, `country`, `legalName`, `supportEmail` | `Tenant` **and** `TenantSetting` | Pick one owner (recommend `TenantSetting` for business settings; `Tenant` keeps identity/lifecycle/routing). Migrate reads, then drop the copies. |
| `department` (text) + `departmentId` (text); `location` + `regionId`     | `TenantMember`                   | Replace by real references (Task 2.2, Task I1); drop old text columns after backfill.                                                             |
| `avatarUrl`                                                              | `User` and `TenantMember`        | Keep on `User`; if per-tenant avatar is a feature, rename to `tenantAvatarUrl`.                                                                   |
| `isDeleted` + `deletedAt`                                                | `File`                           | Keep `deletedAt` only (`WHERE deletedAt IS NULL`); drop `isDeleted` and its index.                                                                |
| `lastPasswordResetAt` vs `passwordChangedAt`                             | `User`                           | `lastPasswordResetAt` is never read in code; drop it.                                                                                             |
| `Tenant.region`, `Tenant.country`, `Tenant.dataRegion`                   | `Tenant`                         | Define meaning (legal country / hosting region); drop the unused one.                                                                             |

### Task J5 (medium): free-text columns that should be constrained

- 55 text columns behave like enums but have no enum or CHECK. Highest value: `Tenant.plan` (should reference `Plan.key` or be constrained), `Tenant.provisioningStatus`, `Tenant.databaseMode`, `Tenant.urlStyle`, `Invoice.status`, `Payment.status`/`provider`, `Refund.status`, `Subscription.provider`, `BillingWebhook.status`, `WebhookEndpoint.status`, `WebhookDelivery.status`, `SupportTicket.status`, `OnboardingProgress.status`, `TenantDbOperation.kind`/`status`, `Permission.scope`/`action`/`riskLevel`, `AppRole.scope`, `Address.localityKind`, `TenantMember.employmentType`.
- Use `CHECK (col IN (...))` for values that evolve (easier than `ALTER TYPE`) and `pgEnum` only for stable sets. Keep open-ended fields (`AuditLog.action`, `Notification.type`, `File.contentType`) as text.
- Type fixes: `User.twoFactorRecoveryCodes` is `json` -> `jsonb` (and confirm the codes are stored hashed, not plaintext); `ipAddress` (`Session`, `AuditLog`, `PlatformAuditLog`) is `text` -> `inet`; `File.tags` is `text` -> `text[]` or `jsonb`; `TenantSetting.allowedEmailDomains` is `text` (CSV?) -> `text[]` or the verified-domain table from Task D1.

### Task J6 (medium): soft-delete and uniqueness rules are not uniform

- Only 7 tables have `deletedAt` (`User`, `Tenant`, `TenantMember`, `File`, `Address`, `ChatMessage`, `PlatformChatMessage`). `User` has the right pattern (`User_email_active_unique`, partial). `[VERIFY FIRST]` that `TenantMember_tenantId_userId_unique` and slug/name uniques on other soft-deletable tables are **partial** (`WHERE "deletedAt" IS NULL`) so a removed member can be re-invited and a deleted tenant slug behaves as designed.
- Decide per business table (e.g. `Lead`): soft delete (`deletedAt`) vs hard delete + audit; document in `docs/NAMING.md`.

### Task J4 (medium): index gaps and noise

- FK columns that appear in **no index** (candidates; check with `EXPLAIN`): hot paths first: `PlatformUserGroupMember.groupId`, `PlatformUserGroupRole.groupId` (read on platform requests), `Notification.recipientMemberId`, `EmailMessage.templateId`, `EmailTemplateVersion.createdById`, `TenantModule.moduleId`, `PlanModule.planId`, `OnboardingProgress.userId`, `FeedbackItem.userId`, `WhatsAppMessage.templateId`, `WhatsAppCampaign.templateId`, `WhatsAppCampaignRecipient.messageId`, `Invoice.planId`. Actor-style FKs (`createdBy`, `updatedBy`, `approvedByStaffId`, ...) only matter if rows of the parent are hard-deleted; skip unless you hard delete users/staff.
- Tenant-scoped tables with **no tenant-leading index**: `ConsentRecord`, `AuditRetentionRun`, `NotificationPreference`, `tenant_scim_tokens`. Add `(tenantId, ...)` indexes that match their queries.
- Noise: `Tenant` has 9 single-column indexes (`country`, `createdAt`, `deletedAt`, `databaseMode`, ...); `User_deletedAt_idx`, `TenantMember_deletedAt_idx`, `User_createdAt_idx` are rarely useful. Check `SELECT relname, indexrelname, idx_scan FROM pg_stat_user_indexes ORDER BY idx_scan;` after a week of traffic and drop zero-scan indexes; use **partial** indexes (`WHERE "deletedAt" IS NULL`) on the real query paths instead. `ChatMessage_live_timeline_idx` and `ChatMessage_tenant_channel_timeline_idx` have the same columns in the schema parse (one is probably partial); confirm they are not duplicates.

### Task J8 (low-medium): columns never read or written by application code (candidates)

Heuristic: the property name appears nowhere in `src/` outside the schema. Decide **implement or drop**; unused nullable columns are cheap but mislead readers.

- Billing (likely half-built features): `Subscription`: `priceSnapshotMinor`, `pausedAt`, `cancelReason`, `defaultPaymentMethodId`, `couponId`, `scheduledPlanId`, `taxIdSnapshot`, `providerCustomerId`; `Invoice`: `discountMinor`, `creditedMinor`, `nextAttemptAt`, `providerInvoiceId`; `Payment.providerInvoiceId`; `SubscriptionChange`: `changeType`, `prorationAmountMinor`. `providerCustomerId`, `priceSnapshotMinor`, `taxIdSnapshot` are normally needed for correct invoicing; implement those or document why not. Drop coupon/pause/proration columns until the feature is scheduled.
- Growth/ops: `Tenant`: `dataRegion`, `signupSource`, `referralCode`, `referredByTenantId`, `utm`. Capture them at signup or drop.
- `WhatsAppBusinessAccount.tokenExpiresAt` should be **implemented** (token expiry alert and refresh job), not dropped. Others: `WhatsAppMessageAttachment.providerMediaId`, `WhatsAppContactConsent.policyVersion`, `WhatsAppScheduledMessage.queueJobId`, `WhatsAppTemplate.approvedAt`, `WhatsAppUsageRecord.actualCost`.
- Misc: `File.sourceModule`, `WebhookDelivery.nextAttemptAt` (retries are driven by BullMQ), `User.lastPasswordResetAt`, `AnnouncementDismissal.dismissedAt`.
- Caveat: a column filled only by a DB default and read through `select()` would also look unused; check each against `SELECT count(*) FILTER (WHERE col IS NOT NULL)` in production before dropping.

### Task J9 (medium): missing columns (by table)

| Table                              | Add                                                                                                                                                                                                                                                                                                            | Why                                                                                                                |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `TenantMember`                     | `shiftId`; real FKs for department and geo (Task 2.2, Task I1); FK on `managerMemberId`                                                                                                                                                                                                                        | org structure and hierarchy                                                                                        |
| `TenantMemberRole`                 | `createdAt`, `validFrom`, `validTo`, `grantedByMemberId`; make `tenantId` NOT NULL                                                                                                                                                                                                                             | time-bound and auditable role grants                                                                               |
| `Lead`                             | `createdByMemberId` / `updatedByMemberId` (J3), geo level columns (I1), `shiftId`, `currency` (or rename `value` to `valueMinor`), `deletedAt`/`version`, unique `(tenantId, lower(email))` if duplicates are unwanted                                                                                         | scoping, money clarity, concurrency                                                                                |
| `Session`                          | `revokedAt`, `revokedReason`, `inet` IP; keep `isRevoked` only if still queried                                                                                                                                                                                                                                | forensic trail (replaces a bare boolean)                                                                           |
| `User`                             | `tokensValidAfter timestamptz` (Task B2) as DB source; partial unique index on normalized `phoneNumber` if phone/OTP login is used                                                                                                                                                                             | token revocation, phone login integrity                                                                            |
| Mutable tables with no `updatedAt` | `Permission`, `ReportRun`, `AuditRetentionRun`, `BillingWebhook`, `EmailMessage`, `PlatformUserGroup`, `PlatformPermission`, `PlatformSupportSession`, `AccountDeletionRequest`, `TenantTombstone`, `DataExportRequest`, `TenantInvitation`, `WhatsAppContactConsent`                                          | status columns change over time; add `updatedAt` or document the table as append-only                              |
| Tables with no `createdAt`         | `RolePermission`, `TenantMemberRole`, `UsageEvent`, `UsageDaily`, `AuditRetentionRun`, `TenantUsageRecord`, `InvoiceSequence`, `PlatformChatChannelMember`, `ChatChannelMember`, `ConsentRecord`, `AccountDeletionRequest`, `TenantTombstone`, `TenantLegalHold`, `AnnouncementDismissal`, `TenantSlugHistory` | most have a purpose-built timestamp (`joinedAt`, `recordedAt`); confirm each and add `createdAt` where none exists |
| Business tables in general         | `updatedByMemberId`, `version integer` (optimistic locking; only `File` has `version`)                                                                                                                                                                                                                         | edit conflicts on shared records                                                                                   |
| `Tenant`                           | FK or CHECK for `plan`                                                                                                                                                                                                                                                                                         | prevents invalid plan keys                                                                                         |

- Nullable `tenantId` appears on 19 tables. For most it means "platform/global row" (`AppRole`, `Policy`, `AuditLog`, `MaintenanceConfig`, ...) and is intended. Make it `NOT NULL` on `TenantMemberRole` and verify `UserGroupMember`, `RolePolicy`, `GroupPolicy`; keep an explicit CHECK (`scope = 'PLATFORM' OR tenantId IS NOT NULL`) where both kinds of rows exist, and describe each policy for the strict RLS generator (Task 1.1).

#### 2B. Addresses

### Task I3 (medium-low): member home address and phone are readable with `members:read`

- `GET /addresses/members/:memberId` requires `members:read`; writes require `members:update`. Anyone who can list members can read every member's home address and phone (personal data).
- Fix: dedicated permissions `member-addresses:read` / `member-addresses:update` (verbs per Task 5.4), granted by default to OWNER/ADMIN and the member themselves (self access through `/me`). Treat it as a PBAC resource if address privacy per department is needed. Mask `phone`, `line2`, `latitude/longitude` for readers without it.

### Task I4 (low-medium): polymorphic owner integrity and lifecycle

- `Address.ownerId` has no FK (it can be a user, tenant, or member id). Deleting or offboarding a member leaves address rows behind, and erasure (Task H4) must delete them explicitly. On `POST /addresses/members/:memberId` the service should verify `memberId` is a member of `req.tenant.id` (the row is stored under the caller's tenant, so there is no cross-tenant read, but unverified owner ids create orphan rows).
- Fix: after the split in I2, give `TenantAddress` real FKs (`memberId -> TenantMember(id) ON DELETE CASCADE` using the composite tenant FK pattern of Task 1.3, or a single `tenantAddress` for tenant-level) and `UserAddress.userId -> User(id) ON DELETE CASCADE`. Add `(tenantId, memberId)` index. Add address deletion to the privacy erasure and tenant purge flows.
- Convert `localityKind` (text) to an enum (`CITY` | `VILLAGE`); rename nothing else.

## Wave 3: org model, hierarchy, scoping

#### 3A. Org structure

### Task 2.1 (feature): new org tables

Create in `src/db/schema/org/` (new domain, exported from `schema/index.ts`). Use the final naming conventions (section 0) and the shared column helpers. All tables have `tenantId uuid NOT NULL -> Tenant(id) ON DELETE CASCADE`, `createdAt`, `updatedAt`, RLS policy (Task 1.1), and composite tenant FKs for children (Task 1.3).

| Table             | Columns (besides common)                                                                                                                                                                                                      | Constraints / indexes                                                                                                   |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `Department`      | `id`, `parentId` (self FK), `name`, `code`, `deletedAt`                                                                                                                                                                       | unique `(tenantId, name)` where `deletedAt IS NULL`; idx `(tenantId, parentId)`                                         |
| `Shift`           | `id`, `name`, `startTime`, `endTime`, `timezone`                                                                                                                                                                              | unique `(tenantId, name)`                                                                                               |
| `MemberDataScope` | `id`, `memberId`, `dimension` (`DEPARTMENT` / `SHIFT` / `GEO`), `departmentId` (nullable FK), `shiftId` (nullable FK), `geoLevel smallint`, `geoEntityId bigint` (**soft reference**), `includeChildren`, `grantedByMemberId` | CHECK that exactly the column matching `dimension` is set; unique per member/dimension/ref; idx `(memberId, dimension)` |
| `TenantGeoAccess` | `tenantId`, `geoLevel`, `geoEntityId bigint` (soft reference), `includeChildren`                                                                                                                                              | PK `(tenantId, geoLevel, geoEntityId)`                                                                                  |

Rules:

- **Do not create a `GeoUnit` table.** The geo master already exists (`geo.geo_entities`, `src/db/geo`, `src/modules/geo`) and lives only in the primary database; tenant tables must not have FKs or joins to it (see Task I1). Validate `geoEntityId` / `geoLevel` against the primary DB when writing rows.
- The member's home address is never used for access decisions.
- Seed script (not a migration) for the geo master refresh is documented in Task I5.

### Task 2.2 (feature): member org model (final)

- `TenantMember` gets only **nullable** `primaryDepartmentId` (FK `Department`) and `shiftId` (FK `Shift`), plus real FKs on `managerMemberId`, `offboardedByMemberId`, `reassignedToMemberId`. **No geo column and no department/geo text columns on the member.** Drop `department`, `departmentId`, `location`, `regionId`, `avatarUrl` after the backfill (Task J2).
- Access scope comes from `MemberDataScope` rows. `buildActorContext` defines `actor.departmentIds = primaryDepartmentId + DEPARTMENT scope rows (children expanded)`, `actor.shiftIds = shiftId + SHIFT rows`, and `actor.geo*Ids` from GEO rows only.
- Behavior with nothing assigned must be **fail-safe**: empty actor sets make DEPARTMENT/SHIFT/GEO conditions match nothing; OWN, ASSIGNED, TEAM and ALL keep working; unresolved `actor.*` values never match NULL resource columns (Task C1).
- Records: new rows default `departmentId` to the creator's `primaryDepartmentId` when present; a per-module tenant setting can require department/geo on create. Geo on a record comes from the record's own address/PIN (the customer's location, not the employee's), validated by the existing `resolveGeo`.
- Data migration: create `Department` rows from distinct `TenantMember.department` / `departmentId` text per tenant and set `primaryDepartmentId`; create `MemberDataScope` rows only where the old `regionId` was clearly used as an access rule (ask the product owner; never invent scopes).
- Update the Member API/DTO/OpenAPI, SCIM mapping, invitations, and member import to the new columns.
- **Acceptance:** a department from another tenant cannot be assigned (DB and API tests); manager cycles are rejected (Task 3.1).

### Task 2.3 (feature): CRUD modules

Create `src/modules/org/{departments,shifts,geo,member-scopes}` following the module layout. Permissions: `departments:{read,create,update,delete}`, `shifts:{...}`, `geo:{read}`, `member-scopes:{read,update}`. Register in `modules.registry.ts`. Audit-log every mutation. Add OpenAPI docs.

#### 3B. Hierarchy and assignments

### Task 3.1 (feature): `MemberHierarchy` closure table

- Columns: `tenantId`, `ancestorId`, `descendantId`, `depth`; PK `(ancestorId, descendantId)`; idx `(tenantId, descendantId)`, `(tenantId, ancestorId, depth)`.
- Service `hierarchy.service.ts`: `setManager(memberId, managerId)` (transactional subtree move), `getTeamMemberIds(memberId, {maxDepth?})`, `rebuildTenantHierarchy(tenantId)`.
- Reject cycles and cross-tenant managers. Rebuild job in BullMQ for repair and for initial backfill from `managerMemberId`.
- Offboarding (`offboardedByMemberId`, `reassignedToMemberId`) must re-parent direct reports.
- **Acceptance tests:** move subtree, 5-level depth, cycle rejection, offboard re-parent, rebuild equals incremental result.

### Task 4.1 (feature): `EntityAssignment`

- Columns: `id`, `tenantId`, `entityType` (text, validated against registry), `entityId`, `assigneeMemberId` (FK), `assignedByMemberId`, `assignedAt`, `unassignedAt` nullable. Unique `(entityType, entityId, assigneeMemberId)` where `unassignedAt IS NULL`. Idx `(tenantId, assigneeMemberId, entityType)`, `(tenantId, entityType, entityId)`.
- Service API: `assign`, `unassign`, `listAssignees`, and a Drizzle helper `assignedToMemberExists(entityType, idColumn, memberId)` returning an `EXISTS (...)` SQL fragment (used by the compiler in Task 5.2).
- Keep `leads.assignedMemberId` as is. Dual-write to `EntityAssignment` from leads service, behind a flag, so the new path can be verified before switching reads.

#### 3C. PBAC extension

### Task 5.1 (feature): richer `ActorContext`

Add to `pbac.types.ts` and build in one function `buildActorContext(req)` (replace the inline construction in `pbac.middleware.ts`):

- `tenantId`, `memberId`
- `teamMemberIds: string[]` (from `MemberHierarchy`)
- `departmentIds: string[]` (primary department + DEPARTMENT scope rows, children expanded), `shiftIds: string[]`
- geo sets per level: `geoStateIds`, `geoDistrictIds`, `geoSubdistrictIds`, `geoLocalityIds`, `geoAreaIds` resolved from GEO scope rows. A scope set at a higher level than the resource column is expanded to descendants using the primary DB geo tables (for example "Gujarat" while the resource only has `districtGeoId` expands to all districts of Gujarat).
- Cache per `(tenantId, memberId)` in Redis for 5 minutes using the version-stamped keys from Task C3; invalidate on hierarchy change, scope change, department change, member role/group change.
- Cap `teamMemberIds` (for example 5,000) with a warning log; above the cap use the `$inTeamOf` subquery operator (Task 5.2).
- Empty sets are valid and mean "match nothing", never "match everything".

### Task 5.2 (feature): new condition operators

Add to `ConditionOperator`, the validator (`pbac-validation`), the compiler **and** the evaluator (they must behave identically):

- `$assignedTo`: `EXISTS` on `EntityAssignment` for `actor.memberId` (argument `entityType`).
- `$inTeamOf`: the column value is `actor.memberId` or any descendant in `MemberHierarchy` (subquery form for large orgs).
- `$isNull` / `$isNotNull`: explicit null checks (needed because Task C1 makes unresolved dynamic values match nothing).
- **No `$geoWithin` operator.** Geo scoping uses the existing `$in` operator against the per-level actor sets (`resource.stateGeoId $in actor.geoStateIds`), which also works for dedicated tenant databases (Task I1).
- Keep fail-closed behavior for unknown attributes and operators.
- **Parity test:** for a matrix of (policy, actor, record) the in-memory evaluator result must equal the SQL-compiled result run against a real Postgres (Testcontainers), including the null cases of Task C1. Put it in `test/pbac-parity.test.ts` and run it **before** adding the operators.

### Task 5.3 (feature): registry and policy templates

- Register attributes in `pbac.registry.ts` per resource: `resource.createdByMemberId`, `assignedMemberId`, `departmentId`, `shiftId`, `stateGeoId`, `districtGeoId`, `localityGeoId`, `isConfidential`.
- Seed **policy templates** (tenant-instantiable, stored as `Policy.templateKey`): `OWN`, `ASSIGNED`, `OWN_OR_ASSIGNED`, `TEAM`, `DEPARTMENT`, `SHIFT`, `GEO`, `DEPARTMENT_AND_SHIFT`, `ALL`. Endpoint `POST /policies/from-template`. Each template expands into a normal `Policy` row so the engine stays single-path. `ALL` is the condition `resource.tenantId $eq actor.tenantId` (an empty condition list evaluates to false by design; add `actor.tenantId` to the context).
- Multiple allow policies combine with OR; different dimensions inside one policy combine with AND; several values of one dimension combine with OR. Document this in `docs/AUTHORIZATION.md`.
- Add `Policy.enforced` (Task C2) and `Policy.createdByMemberId` / `createdByStaffId` (Task L1).

### Task 5.4 (medium): separate create/update permissions and verb standard

Audit `modules.registry.ts` and all `requirePermission` usages. Produce `docs/permission-audit.md` listing every key. Standardize verbs: `read`, `create`, `update`, `delete`, plus `approve`, `export`, `invite`, `assign`. Replace `write` with `create` + `update` via a migration that maps existing role grants (role with `x:write` receives both). Resources plural.

- Support-session scope presets (`middleware/support.ts`) and role seeds must be updated in the same change.
- Apply the verb standard (`create`/`update`/`delete`/`read` + special verbs) to every key listed above, including support presets, role seeds, and the `AppModule` registry. Migration maps existing `x:write` grants to `x:create` + `x:update`. Add a unit test that every `requirePermission('...')` key exists in the registry (catches misspelled keys).

### Task I1 (design): geo scoping must use soft references, not FKs or joins

- Because tenant data can live in a dedicated database without the `geo` schema, **do not** add FKs or SQL joins from tenant tables to `geo.geo_entities`, and do not add a `GeoUnit` table or `path` / closure columns or a `$geoWithin` operator.
- Instead copy the pattern `Address` already uses: scoped business tables (`Lead`, `Order`, ...) get **denormalized level columns** `stateGeoId`, `districtGeoId`, `subdistrictGeoId`, `localityGeoId`, `areaGeoId` (nullable bigint, no FK) or an `addressId` that points to an `Address` row, and these are filled by the same `resolveGeo` validator. Index `(tenantId, stateGeoId)` and `(tenantId, districtGeoId)` as needed.
- Scope rows: `MemberDataScope(tenantId, memberId, dimension='GEO', geoLevel smallint, geoEntityId bigint)`; `TenantGeoAccess(tenantId, geoLevel, geoEntityId)` (the tenant boundary). Validate `geoEntityId` / `geoLevel` against `geo.geo_entities` in the **primary** DB at write time, never via FK.
- `buildActorContext` (Task 5.1) resolves the member's scopes to **sets per level**: `geoStateIds`, `geoDistrictIds`, `geoSubdistrictIds`, `geoLocalityIds`, `geoAreaIds` (cached; expand descendants from the primary DB geo tables when a scope is set at a higher level than the resource column, e.g. "Gujarat" scope while the resource only has `districtGeoId` -> expand to all district ids of Gujarat). PBAC then needs only the existing `$in` operator: `resource.stateGeoId $in actor.geoStateIds`. No new SQL operator is required, and it works identically in shared and dedicated databases.
- `TenantMember.regionId` (text) is dropped (Task 2.2); the member carries no geo column. Geo access exists only as `MemberDataScope` rows, and geo on a record comes from the record itself.
- Tests: scope on a state expands to its districts; resource in another state is invisible; works against a dedicated-DB tenant without a `geo` schema.

#### 3D. Scenario tests

### Task L3 (test): scenario regression suite

- Implement S1-S6 from `DB_ERD_GUIDE.md` section 5 as integration tests (agent own/assigned, manager team, regional head geo, supervisor department+shift, auditor with enforced export deny and expiring role, member with no scope). Each test asserts list, count, export and single-record endpoints agree, and runs against both a shared-DB tenant and a dedicated-DB tenant.
- Add the null cases: member with no department vs record with no department must not match; manager with no reports sees only own records.

## Wave 4: roll out to business modules

#### 4A. Rollout

### Task 6 (feature): roll PBAC out to business modules

Use `leads` as the reference implementation (see "Reference implementation notes"). Order: `leads` (extend), `files`, `addresses`, `groups`, `notifications` (user-scoped), then every other module that lists tenant records. For each module:

1. Add ownership and scope columns where missing: `createdByMemberId`, `updatedByMemberId`, `departmentId` (FK), `shiftId` (FK), and the denormalized geo level columns `stateGeoId`, `districtGeoId`, `localityGeoId` (soft references, nullable) when the record has a location; composite index `(tenantId, <scope column>)` per real filter.
2. Declare the resource in `PBAC_REGISTRY` with actions and attributes (create and update are separate actions; add `reassign`, `approve`, `export` where relevant).
3. Use `applyPolicyScope` in the repository **list, count, search, export and aggregate** queries (the usual leaks).
4. Single-record routes use `requirePolicy({ getTargetResource })`; updates re-evaluate the **proposed** record.
5. Tests: allow own, deny other's, team scope, department+shift AND, geo scope, deny override, cross-tenant, member with no scope, list/count/export agreement, shared and dedicated DB.
   Document the OWNER and support-session bypass in `requirePolicy` and write an audit entry whenever the OWNER bypass is used on a write action (Task H1).

### Task R5 (medium): files are tenant-wide and sharing shares the write permission

- `files.routes.ts` maps HTTP method to permission: `GET` -> `files:read`, `DELETE` -> `files:delete`, everything else (upload, update, restore, **create/revoke share**, version restore) -> `files:write`. In tenant mode `listFiles` returns every file of the tenant to any member with `files:read`; there is no ownership, folder or department scope.
- Fix (part of the module rollout, Task 6): split the verbs per Task 5.4 into `files:create`, `files:update`, `files:share`, `files:delete`, `files:read`; make `files` a PBAC resource with `OWN`, `TEAM`, `DEPARTMENT` and folder-based scopes (`FileFolder` gets `departmentId`; `File.ownerMemberId` per Task L1); apply `applyPolicyScope` in `findFiles`, `findFolders`, stats and the SSE stream (`/events/stream`) so events do not leak other members' file names. Keep `if (!req.tenant) return next()` only for the personal-file path and test that it cannot be reached with a tenant header.
- Tests: member A cannot list or download member B's private file; share creation needs `files:share`.

### Task H2 (low): reference integrity and input hygiene in leads

- `assignedMemberId` is validated as a UUID only; it is not checked to be an ACTIVE member of the same tenant, and the FK is not tenant-consistent (Task 1.3 composite FK). Add a service check (`findTenantMember(tenantId, assignedMemberId)`) and return a generic 400, not a raw FK error.
- `departmentId` / `regionId` are free strings (<= 50 chars); they are replaced by a real `departmentId` FK and the geo level columns in Task 6.
- `search` has no max length and `%` / `_` are not escaped (same as Task G3). Add `.max(100)` and shared escaping helper `escapeLike()`.

### Task H3 (low): service-level policy checks are conditional

- `leadsService.updateLead` only re-evaluates policy when `!isOwnerOrSupport && actorContext && hasRolesOrGroups`; a missing `actorContext` silently skips the checks. The route middleware denies first today, but defense in depth should not depend on it. If a non-owner, non-support caller reaches the service without `actorContext`, throw 403.
- Leads is **PBAC-only** (no `leads:*` keys in RBAC), so a non-OWNER member sees nothing until a policy exists. Ship default policy templates (Task 5.3) and make this visible in the role/policy admin UI so it is not mistaken for a bug.

## Wave 5: operations, performance, delivery pipeline

#### 5A. Platform operations

### Task 7 (medium): performance and scale

1. Composite indexes starting with `tenantId` on every large table, aligned to real list filters (`(tenantId, status, createdAt DESC)`); use `EXPLAIN` on the top list queries with a 1M-row seed and commit the findings. Index and noise cleanup lives in Task J4.
2. Partition `AuditLog` and other append-heavy tables (login events, notifications, usage events) by month with a retention job; verify first what already exists.
3. Cache invalidation matrix: one test per write path (role change, role-policy attach/detach, group membership, hierarchy move, scope change) asserting the next request sees the new permissions.
4. Load-test the permission path (`k6` or `autocannon`): p95 overhead of an authorized scoped list request below 50 ms with a warm cache.
5. UUID v7 for new high-write tables (optional, measure first).
6. Document the connection budget `(api + worker replicas) * DB_POOL_MAX < max_connections`; consider RDS Proxy.
7. Request-time overhead of `resolveTenantContext` is Task 1.7; password hashing is Task B5.

### Task R7 (medium): test coverage gaps in security-relevant modules

By file-name/import mapping (a heuristic; confirm with a coverage report): **no tests** reference `developers` (API keys, webhooks: 1,100 lines), `announcements`, `feature-flags`, `maintenance`, `internal`, `optional-modules`, `health`. **Thin coverage**: `chat` (3,800 lines, 1 test file), `whatsapp` (5,200 lines, 1), `privacy` (1,900 lines, 1), `analytics` (1,200 lines, 1), `scim` (2), `users` (2), `leads` (2, the reference module), `files` (4).

- Do: add a coverage report to CI (Task M4) and thresholds for the modules named in Task M4; add tests alongside each security task in this plan (API key IP/scope tests with F1/F2, webhook redirect test with F5, SNS signature fixtures with R1, share lock with R4, staff reset with R2, chat tenant/participant isolation, WhatsApp webhook signature and quota tests, privacy erasure coverage with H4).
- Add a cross-module "tenant isolation matrix" test: for every list/get/update/delete route of every tenant module, user of tenant B gets 404/403 for tenant A's ids (the existing `tenant-isolation.test.ts` is the base; generate the route list from `routes.json`/OpenAPI).

### Task R9 (low): public feature-flag evaluation and plan limits

- `GET /feature-flags/resolve` and `/feature-flags/evaluate/:key` use `optionalAuth`, so unauthenticated callers can evaluate flags. `[VERIFY FIRST]` what they return: internal flags, rollout percentages and targeting rules must not be visible to anonymous users; expose only flags marked `public`, and rate-limit the endpoints.
- Plan entitlements are enforced for six keys only (`members.max`, `storage.gb`, `sso.saml`, `sso.scim`, `audit.export`, `groups.enabled`). Decide whether API-key count, webhook-endpoint count, WhatsApp message volume, chat history and report runs need plan limits; add them to `entitlements.defaults.ts` and `enforceLimit` call sites, and show usage in the billing UI.

### Task R12 (medium): chat rate limiting and message fan-out cost

- `chat.routes.ts` has no route-level limiter (only the global limiter), so one member can flood a channel with messages, reactions or channel creations (message body is capped at 4,000 characters, which is fine).
- `sendMessage` loads all channel members and emits one `chat:channel:updated` socket event **per member** on every message, plus a members query each time. In a 5,000-member public channel that is 5,000 emits and a large query per message.
- Fix: per-user and per-channel limiters (for example 20 messages per 10 seconds, 5 channel creations per hour) with a clear 429 response; emit the message once to the channel room and update unread counters lazily (per-actor `lastRead` pointer compared to the channel's `lastMessageAt`, or a batched/debounced per-actor update); cap public channel size or switch to a join-on-demand model; load members only when the preview/unread logic needs it. Load test a 5k-member channel.

### Task R13 (medium): WhatsApp campaign sending has no pacing, tier, or quota enforcement

- Good: a campaign requires an `APPROVED` template, and recipients are filtered by consent (marketing templates need `OPTED_IN`, other categories only exclude `OPTED_OUT`).
- Gap: the `WHATSAPP_SEND` worker is created with `concurrency: 5` and **no `limiter`**, and `whatsapp-send.processor.ts` does no pacing or backoff on provider throttling. A large campaign can exceed Meta's per-phone-number throughput and the account's messaging tier, causing 429s and quality-rating drops (which can block the tenant's number). No per-tenant monthly quota or daily tier check was found in the enqueue or send path (the usage service exists; `WhatsAppUsageRecord.actualCost` and `WhatsAppScheduledMessage.queueJobId` are unused, see Task J8).
- Fix: BullMQ limiter with a per-tenant group key (for example `limiter: { max: <tier rate>, duration: 1000, groupKey: 'tenantId' }`); enforce the account's messaging tier and the plan quota before enqueue and again at send time; pause the campaign automatically on repeated 429 or quality-rating downgrade webhooks; persist provider message ids, failure reasons and retry counts; make scheduled messages use the queue (and the `queueJobId` column) or drop the column; use the actor naming of Task L1 (`campaign.createdBy || 'system'` becomes `createdByMemberId`).
- Tests: campaign of 10,000 recipients respects the configured rate; quota exhaustion stops sending; opt-out between enqueue and send is honored.

### Task R15 (low): chat authorization details to keep and tighten

- Good: every message operation re-checks channel membership; a parent message must belong to the same channel; mentions are limited to active channel members; edit is author-only; delete is author or channel admin; pin is admin-only; direct channels cannot receive new members; chat managers still need membership to read private channels.
- Tighten: message edits have no time window and no stored edit history (add `editedAt` plus a history table if you need compliance evidence); deletes are soft deletes only, so legal hold and erasure (Task H4) must cover message bodies and attachments; joining a public channel has no size cap (see Task R12).

### Task M3 (medium): container and runtime hardening

- `FROM node:25-bookworm-slim`: Node 25 is an odd-numbered (non-LTS) release line; it reached end of life in mid-2026 (verify). Verify on nodejs.org/releases and move to the current LTS line (the frontend repo already uses `node:26-alpine`; use the same even-numbered LTS in both repos, 24.x if you prefer the older LTS), pin the base image by digest, and let Dependabot/Renovate bump it.
- ECS: `readonlyRootFilesystem: false`; set `true` and mount `/tmp` as a writable volume. The runtime image still ships `postgresql-client` (keep it only if a job really needs `pg_dump`/`psql`; otherwise remove it, or move those jobs to a separate maintenance image). Add `linuxParameters.initProcessEnabled`/drop capabilities if not already default, and `ulimits` for open files (sockets).
- The **worker** task has no `healthCheck`. Add a liveness signal (for example the worker writes a Redis heartbeat key every 15 s and a tiny script checks it, or expose `/health/live` on an internal port). Without it `wait-for-service-stability` can pass while the worker is stuck.
- Stop timeouts are consistent (API 60 s vs 25 s forced exit; worker 120 s vs 55 s). Keep.

### Task M4 (medium): CI/CD supply chain and release safety

- Good: actions pinned by commit SHA, OIDC role assumption (no static AWS keys), `concurrency` control, non-superuser DB role in CI so RLS is exercised, Postgres + Redis services, `db:check`, migrations run as a separate ECS task that must succeed before new code deploys, `environment: production`, `wait-for-service-stability`.
- Add: container image scan (Trivy or ECR enhanced scanning) failing on HIGH/CRITICAL; SBOM + build provenance (`docker/build-push-action` with `provenance`, `sbom`); secret scanning (gitleaks); SAST (CodeQL or Semgrep); `npm audit` currently covers production dependencies only at `high`; add a scheduled weekly full audit; coverage threshold on `npm run test:coverage` for `modules/rbac`, `modules/pbac`, `middleware`, `db/tenancy`.
- The smoke test **silently skips** when `PROD_API_BASE_URL` is unset ("skipping remote smoke test"). Make it fail instead.
- `[VERIFY FIRST]` the ECS services have `deploymentCircuitBreaker { enable: true, rollback: true }` (the workflow comment claims automatic rollback; it only happens if the service is configured that way), and the GitHub `production` environment requires reviewers.
- There is no staging environment between PR and production. Add one (same task definitions, separate DB/Redis) and run the migration and smoke tests there first; this matters most for the large migrations in Task J and Task 1.1.
- Migrations run **before** the new code is live, so every migration must be backward compatible with the running version (expand/contract). Add a CI check that fails on destructive statements (`DROP COLUMN`, `DROP TABLE`, `ALTER COLUMN ... TYPE`, `SET NOT NULL` on a populated column) unless the file carries an explicit `-- destructive-approved: <ticket>` marker.
- `eslint-baseline.json` holds 113 existing violations. Track burn-down (fail CI when the count increases, and reduce it over time).

### Task M5 (medium): queue operations

- Good: retries with exponential backoff, bounded retention, `UnrecoverableError` for non-retryable cases, workers re-check tenant, operator and permissions inside the job (member import), `runWithTenantDb` for tenant context, graceful close waits for active jobs.
- Gaps: (a) `worker.on('failed')` only logs. Alert (Sentry event or metric) only on **final** failure (`job.attemptsMade >= job.opts.attempts`) and expose a "failed jobs per queue" gauge; there is no dead-letter handling beyond Bull Board. (b) Failed jobs are kept 7 days / 10,000 entries in Redis and their payloads include emails and webhook bodies (personal data); shorten to 24-48 h or store redacted payloads, and align with the privacy retention policy (Task H4). (c) `[VERIFY FIRST]` idempotency of external side effects: if the provider accepted an email/WhatsApp message but the job then failed, a retry sends it twice; check `EmailMessage`/message ledger by a deterministic key before sending, and set `jobId` for dedupe when enqueueing.
- **Redis eviction:** `CACHE_REDIS_URL`, `QUEUE_REDIS_URL`, `SOCKET_REDIS_URL` exist, but the task definitions pass only `REDIS_URL`, so cache, queues and sockets probably share one Redis. BullMQ requires `maxmemory-policy noeviction`; a cache-friendly `allkeys-lru` policy can evict queue and refresh-token keys (also relevant to Task B4). Use separate Redis instances/parameter groups for queues and cache, or confirm `noeviction` and size memory with headroom.

### Task M6 (low-medium): configuration guards

- `env.ts` validates well and has strong production checks. Add: in production, assert that `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_PLATFORM_SECRET`, `JWT_SUPPORT_SECRET`, `BFF_SHARED_SECRET`, `INTERNAL_API_SECRET`, `ENCRYPTION_KEY` are pairwise different; require `META_APP_SECRET` when WhatsApp is enabled and `RAZORPAY_WEBHOOK_SECRET` when billing is enabled (today missing values only make webhooks fail closed at runtime); set `SENTRY_SAMPLE_RATE` below 1 in production (default is `1.0`).
- Database roles: the task definitions inject only `DATABASE_URL`; `DATABASE_MIGRATION_URL` is optional and not in the secret list, while the migration task reuses the API task definition. `[VERIFY FIRST]` which role runs migrations and RLS setup. Target: migrations/DDL use a privileged owner role (separate secret, only the migration task gets it); the API and worker use a role that cannot run DDL and cannot bypass RLS (`NOBYPASSRLS`, not table owner or `FORCE` enabled), which also supports Task 1.1.

### Task H5 (low): audit log hardening

- Good: tamper-evident hash chain, DB triggers that block `UPDATE` and guard purges (`0042_audit_immutability_and_chaining.sql`), field redactor (passwords, tokens, secrets, authorization), outbox for reliable writes, plan-based retention.
- Improve: the chain uses plain SHA-256, so anyone with DB owner rights can disable the trigger, rewrite rows, and recompute it. Use HMAC with a key held in KMS/Secrets Manager, and periodically anchor the latest chain hash outside the database (for example an S3 object with Object Lock, or an external log). Add a scheduled `verify-audit-chain` job and an alert on mismatch.

### Task I5 (low): geo cache and data operations

- `geo.service.ts` caches `geo:children:{parentId}:{level}:{q}`, where `q` is arbitrary user text (up to 100 chars). Each distinct search creates a Redis key, so a client can fill Redis with junk keys within the rate limit. Cache only when `q` is empty (or length >= 3 with a short TTL and a global cap), and cap `limit` at 200 for searches (it is 2000 now).
- `[VERIFY FIRST]`: all geo queries filter `is_active = true`; indexes exist on `(parent_id, level_id, name text_pattern_ops)` and on the PIN tables; the `geo` schema and its data load are reproducible (documented seed/refresh job with `source` versioning), and `geo.geo_lookup` is not callable without the rate limiter. The `geo` schema is not created by Drizzle migrations in the sections I read; make the load/refresh step part of `docs/`.

## Wave 6: frontend

#### 6A. Frontend

### Task N5 (medium): UI permission gating is incomplete and partly wrong for PBAC

- The UI hides things using RBAC permission strings from `context.permissions` (`hasTenantPermission`, `sidebar-nav`). Leads are **PBAC-only** on the backend, but the frontend checks `leads:create` and `leads:delete` (`leads-table.tsx`, `leads/new/page.tsx` via `TenantPermissionGate`). These keys do not exist in the backend, so every non-OWNER member who is allowed by a policy sees no Create/Delete buttons and is blocked from `/leads/new` (OWNER passes through `*`). Functional bug, and every future PBAC module will repeat it.
- `config/permissions.ts` is a hand-maintained copy (89 keys). A comparison against backend literals found five frontend keys with no match: `api-keys:read`, `api-keys:write`, `webhooks:write`, `leads:create`, `leads:delete`. `[VERIFY FIRST]` the API key / webhook ones against the real permission catalog (the backend may build those keys dynamically); if they do not exist, the developer settings page is hidden for non-owners.
- Fix: (1) backend `GET /me/capabilities` returning RBAC keys **and** PBAC results per resource (`{ leads: { create: true, read: 'TEAM', update: 'ASSIGNED', delete: false } }`, evaluated with the same policy engine and actor context), and per-record `permissions` flags in list/detail responses (`canUpdate`, `canDelete`, `canReassign`) so buttons match what the API will allow; (2) generate `config/permissions.ts` from the backend catalog (OpenAPI extension or `GET /permissions/catalog`) and fail CI on drift; (3) one `usePermission(key)` / `useCan(resource, action)` hook and `<Can>` component replacing the ad-hoc `hasTenantPermission(...)` calls; (4) `sidebar-nav` returns `true` while `userPermissions` is undefined (fail-open UI during load); show a skeleton or hide until loaded. UI gating stays a UX layer; the backend is the authority.

### Task N6 (low-medium): CSP and header tightening

- Good: per-request nonce with `strict-dynamic` in production, `frame-ancestors 'none'`, `upgrade-insecure-requests`, `base-uri`/`form-action` restricted, static security headers, HSTS, `poweredByHeader: false`, tenant `x-tenant-*` headers stripped before routing.
- Tighten: `object-src` currently allows `'self' blob:` plus the storage list (which includes `data:` and `https://s3.amazonaws.com`); set `object-src 'none'` unless a feature really needs `<object>`/`<embed>`, and use the exact bucket host from env instead of the shared `s3.amazonaws.com` origin for `img-src` / `media-src` / `frame-src`; drop `data:` from `frame-src`. Add a `report-to` / `report-uri` endpoint so violations are visible; consider `Cross-Origin-Opener-Policy: same-origin`. `Permissions-Policy` sets `camera=(), microphone=(), geolocation=()`: confirm no feature (WhatsApp media capture, address lat/long picker) needs them.
- Cookies: keep `httpOnly`, `SameSite=Lax`, `Secure` in production, refresh cookie scoped to `/api/auth`. Add the `__Host-` prefix to the access cookie and `__Secure-` to the others; make `COOKIE_SECURE=false` a hard error when `NODE_ENV=production` (only allowed for localhost).

### Task N7 (low): operations and CI (same gaps as Task M4)

- `Dockerfile` uses `node:26-alpine` while the backend uses `node:25`; align both on the same even-numbered LTS (see corrected Task M3). `deploy/task-def-web.json`: set `readonlyRootFilesystem: true` (Next standalone needs `/tmp` and `.next/cache` as writable volumes) and add `TRUST_PROXY` explicitly (the frontend reads the string `"true"`, the backend a hop count; use consistent naming).
- CI has `format:check`, `typecheck`, `lint`, unit tests, build, Playwright e2e (`foundation-e2e.yml` runs a module matrix), SHA-pinned actions, OIDC deploy. Add image scan, SBOM/provenance, secret scanning and SAST as in Task M4, `npm audit` for dev tooling on a schedule, and a contract test that fails when the backend OpenAPI changes in a way that breaks `lib/api/types.ts` (README already lists OpenAPI type generation as a TODO).
- `lint:hrefs` (`scripts/check-tenant-hrefs.mjs`) and ESLint architecture boundaries are good guards; keep them in `npm run check`.

### Task R8 (low): frontend defects found by the pattern scan

- `features/audit/components/audit-logs-table.tsx` calls `fetch('/api/v1/tenants/${tenantId}/audit/verify')`. The app has no `/api/v1` route (the BFF is `/api/proxy/...`), so the request fails, `res.json()` is swallowed, and the UI shows "Audit chain verification detected potential tampering". A routing bug is reported to the user as a possible security incident. Use the shared API client (`/api/proxy/tenants/{id}/audit/verify`), and treat a failed request, a non-JSON response and `verified: false` as three different states (error toast vs. tampering alert).
- Other direct `fetch` calls (`features/audit/api.ts`, `features/platform/*`, S3 presigned uploads) are fine but should go through one helper so error handling, CSRF header and timeouts are consistent.
- `target="_blank"` links without `rel="noopener noreferrer"` in `provision-tenant-dialog.tsx`, `provision-tenant-page.tsx`, `tenant-url-card.tsx`, `tenant-sso-card.tsx`, `reports-manager.tsx` (modern browsers imply noopener, add it anyway and add an ESLint rule `react/jsx-no-target-blank`).
- 23 `eslint-disable` / `@ts-expect-error` comments: review each and require a reason comment. `NEXT_PUBLIC_SHOW_DEV_TOKENS` is guarded by `NODE_ENV !== 'production'`; keep that guard and make the production build fail if the variable is set.
- No `console.log` and only one `any` in the frontend source: keep the lint rules that enforce it.

### Task 8 (feature): frontend features and permission layer

1. **Types:** generate `lib/api/types.ts` from the backend `/docs/openapi.json`; add `npm run gen:api` and a CI drift check (Task N7).
2. **Permission layer:** one `usePermission(key)` / `useCan(resource, action)` hook and a `<Can>` component replacing the ad-hoc `hasTenantPermission(...)` calls; data source is the backend `GET /me/capabilities` (Task N5). UI gating is UX only; the backend is the authority.
3. **New features** (follow `api.ts -> keys.ts -> queries.ts -> components -> index.ts`; nav in `config/site.ts`, prefix in `lib/auth/paths.ts`): `features/org` (departments, shifts, member scope assignment with a geo picker over `/geo`), `features/hierarchy` (reporting tree and change-manager with cycle errors), `features/rbac` (role list, permission matrix per `AppModule` with a checkbox per verb), `features/policies` (template picker first, advanced JSON editor second, "dry-run member X on record Y" using the existing `features/access-simulator`), `features/assignments` (reusable assign control). Check what already exists in `features/{rbac,policies,access-simulator,user-groups}` before creating anything.
4. **Explain access:** list pages show a scope chip ("Showing: assigned to me / my team / Gujarat"); the backend returns `scopeSummary` in list `meta`. Show "no department / region assigned" hints for members with empty scope.
5. **Tests:** Vitest for the hooks and `<Can>`; Playwright for agent own/assigned, manager team, regional head, admin editing the role matrix.
6. Keep ESLint boundaries (`app -> features -> components -> lib`); features never deep-import each other.

## Wave 7: documentation

#### 7A. Docs and ADRs

### Task 9 (medium): documentation and conventions

1. `docs/AUTHORIZATION.md`: layers (tenant -> RLS -> RBAC -> PBAC scope), operator reference, template list, combination rules, bypass rules, the actor-context definition, how to add a new protected resource (checklist from Task 6).
2. `docs/NAMING.md`: the conventions in section 0 plus the exceptions (`tenant_sso_configs`, `tenant_scim_tokens`, `tenant_secrets`, the `geo` schema use snake_case), permission verbs, and the enum/CHECK rule.
3. Update `AGENTS.md` / `GEMINI.md` in both repos with the "new tenant table checklist": `tenantId NOT NULL`, composite FKs, RLS policy, leading-`tenantId` index, `createdByMemberId`/`updatedByMemberId`, scope columns, audit, tests.
4. ADRs in `docs/adr/`: closure table vs ltree, PBAC templates, RLS fail-closed design, geo soft references, SSO domain verification rule, support approval flow, short-transaction tenant context.
5. Keep `DB_ERD_GUIDE.md` and the `erd/*.mermaid` files in the repo (regenerate when the schema changes).

### Task R10 (low): tenant-side modules reviewed lightly

`users` (profile, e-mail change with hashed single-use token and global token revocation, data export, delete request), `notifications` (all queries filtered by `recipientUserId`; platform broadcast requires platform permission), `announcements`, `support` tickets (permission middleware on every route), `onboarding`, `groups` routes (permission on every route) and `chat` repository (every function mentions `tenantId`) showed no new critical findings in a route-protection matrix of all 501 routes and a repository tenant-filter scan. Not read line by line: chat message edit/delete authorship, WhatsApp campaign throttling, tenant analytics queries, onboarding rules. Keep these in the test plan (Task R7).

## Reference implementation notes (areas reviewed with no critical findings)

### Leads (the PBAC reference module)

- Every repository query filters by `tenantId`; list and count share one `whereClause` that includes the compiled PBAC scope; `hasDenyAll` or an empty clause returns an empty page (fail closed); single-record routes evaluate against the stored record; updates evaluate the **proposed (merged) record** and have separate `reassign` and `set_confidential` actions; `createdBy` is stamped server-side, not read from the body; support sessions cannot read confidential leads unless `FULL_ADMIN`. Use this module as the template for Phase 6 and copy its tests.

### Billing ingress

- Good: Razorpay webhook verifies HMAC over the **raw body** with `timingSafeEqual`, fails closed if the secret is missing, is rate-limited (`billingWebhookLimiter`), and inserts the event id atomically for idempotency; checkout verification checks the payment signature server-side and re-fetches the payment from Razorpay.
- `[VERIFY FIRST]` `routes: ['/webhooks', '/webhooks/razorpay']` both hit one controller. Confirm that `handleBillingWebhook` (service) is reachable only after signature verification and that `provider` cannot be chosen by the caller to skip it. Review `billing.tax.ts`, invoices, and entitlements in part 2.

### Files

- Good: allow-listed content types, presigned POST with `content-length-range` and `eq $Content-Type`, 5-minute URLs, async scan with quarantine, downloads only when `scanStatus === 'CLEAN'`.
- `[VERIFY FIRST]` `ALLOWED_TYPES` contents: if it contains `image/svg+xml`, `text/html`, or similar, serving them inline from your own origin is stored XSS. Force `ResponseContentDisposition: attachment` for non-image types, add `X-Content-Type-Options: nosniff`, and serve user files from a separate cookieless domain.
- `[VERIFY FIRST]` behavior when the scanner is disabled or down: `requireAvailableFile` blocks everything that is not `CLEAN`, so `SKIPPED` / `FAILED` files become unusable. Make sure dev/staging has the scanner (or a `SKIPPED -> allowed` rule limited to non-production) and add retry / alert for `FAILED`.
- `[VERIFY FIRST]` S3 object keys are prefixed with `tenantId`, the bucket enforces encryption at rest and blocks public access, and `ServerSideEncryption` is set or defaulted at bucket level.

### WhatsApp and chat

- Good: Meta webhook verifies `X-Hub-Signature-256` over the raw body with a timing-safe compare, rejects the default verify token in production, uses payload-fingerprint idempotency, routes events to tenants by `phoneNumberId` / `wabaId` through a platform registry, and stores access tokens encrypted with a purpose-bound context (`whatsapp-token`).
- Sockets: handshake supports tenant user / support session / staff; support sessions are limited to their tenant rooms; `room:join` re-checks membership and permissions on every join; `sockets/lifecycle.ts` runs an access monitor and disconnects expired or revoked sessions (Task B2's `tokensValidAfter` should also be checked in that monitor).
- `[VERIFY FIRST]` in `chat.repository.ts` (2,100 lines): every query filters by `tenantId` and by conversation participation, not just by id; message edit/delete checks authorship.
- `[VERIFY FIRST]` WhatsApp: per-tenant send quotas and campaign throttling, opt-out handling, template approval before bulk send, and a unique index on `phoneNumberId` across tenants in the platform registry.

## Good practices already in place (keep and protect with tests)

- `x-tenant-id` accepted only with a valid BFF secret (timing-safe compare, supports rollover); membership and status are always verified; maintenance-mode write block; dedicated-DB schema version gate; `FORCE ROW LEVEL SECURITY` + `NOBYPASSRLS` roles; `assertTenantScope` write guard.

- Login: timing parity with a dummy hash, exponential account lockout, generic forgot-password response, `SUSPENDED`/`DEACTIVATED`/unverified checks.
- Refresh tokens: one-time use with rotation and family revocation on reuse; refresh cookie is path-scoped; all cookies `httpOnly`, `secure` in production.
- Separate secrets for access, refresh, platform, and support tokens; production guards for default BFF secret and `ENCRYPTION_KEY` reuse.
- Verification / reset / magic-link tokens are hashed and single-use; `authLimiter` is fail-closed; impersonation requires authorization (non-owners cannot impersonate owners) and is audited.

- Permissions are defined per module (`*.permissions.ts`) and registered centrally; platform vs tenant scope is enforced when building roles.
- Deny-over-allow within a tier, `default_deny` when nothing matches, empty `all/any/none` evaluate to false, condition tree depth capped at 5, resource/action validated against the registry.
- `cache.wrap` has a stampede lock; `explainMemberAccess` and `MatchedPolicyTrace` give a good base for a "why does this user have/not have access" UI.

- SSO: server-side one-time state, nonce, PKCE, SAML signature validation, `InResponseTo` check, assertion replay record (`recordSamlAssertion`), strict `validateReturnTo`, JIT is opt-in per tenant, claimed domain required to activate.
- SCIM: bearer token hashed, status/expiry/IP/last-used checks, rate limit, RFC 7644 error shapes.
- Members: last-OWNER guards (remove and offboard), only owners can grant/revoke OWNER, audited ownership transfer, offboarding reassigns.

- Customer-side support access re-validates the live `SupportSession` on every request (`loadActiveSupportAccess`): status, expiry, staff active, tenant opt-out (`allowSupportAccess`), tenant status, target member still active.
- Nested impersonation blocked; only SUPER_ADMIN can target a workspace Owner; reason required; duration capped 5-120 min; scope presets (READ_ONLY / ASSIST / FULL / FULL_ADMIN).
- DB ops enforce backup confirmation and a proper four-eyes check (approver != requester).
- Staff status and permissions are read from the DB per request; login uses a dummy hash for timing parity; 2FA secrets are encrypted at rest; recovery codes are hashed; 2FA verification has an attempt cap.

- API keys: random 16-byte secret with prefix, SHA-256 stored hash, shown once, expiry, revocation, rotation, per-key rate limit, scope check helper.
- Webhooks: HMAC-SHA256 over `timestamp.payload`, secrets encrypted at rest and shown once, secret rotation, 10 s timeout, 5 attempts then `FAILING`.

- Soft geo references with name snapshots (right choice for dedicated tenant DBs and geo data refreshes); server-side hierarchy and PIN validation; one default address per owner/type via partial unique index; audit logging on address changes; geo endpoints authenticated and rate limited with escaped LIKE input.

- `server.ts`: LB-aware graceful shutdown (readiness flips to 503, 5 s drain, forced exit under the ECS stop timeout), `keepAliveTimeout` above the ALB idle timeout, request timeout from env, `uncaughtException` exits so the orchestrator restarts the task.
- Multi-stage Docker build as non-root `node` with `dumb-init`, production-only dependencies, migrations copied into the image.
- Production-only guards in `env.ts` (default secrets rejected, `ALLOW_UNSCANNED_FILES` forbidden in production, encryption key length checks).

- BFF pattern: access token and refresh token live only in httpOnly cookies; the refresh cookie is path-scoped to `/api/auth` and never reaches the data proxy; `/auth/*` is blocked on the data proxy (see N1 for the bypass check); CSRF protection via same-origin / `Sec-Fetch-Site` checks plus `SameSite=Lax`; `x-bff-secret` is sent to the backend with a production guard against the default value; 15 s upstream timeout.
- `safeNextPath` rejects `//`, `/\`, control characters and `/api/` targets (open-redirect safe); tenant handoff uses a one-time code redeemed server-side and bound to the host.
- XSS hygiene: `isomorphic-dompurify` (with a strict forbid list and `ALLOW_DATA_ATTR: false`) for every email-HTML `dangerouslySetInnerHTML`; the tenant theme `<style>` is generated only from validated tokens (hex regex, radius regex, font allow-list, sanitized selector); `server-only` / `client-only` boundaries.
- The dev-only storage proxy returns 404 in production and rejects dot segments.

## Not reviewed yet (do not assume these are fine)

- Backend: tenant-side `analytics`, `onboarding`, `optional-modules`, `maintenance`, billing tax calculation (`billing.tax.ts`) and invoice PDF/number generation, `platform-tenants.service.ts` internals (routes and permissions were reviewed), `addresses` service beyond geo validation. The backend test suite was not run (it needs Postgres/Redis); only its file layout was mapped to modules.
- Frontend: UI logic and accessibility of the ~25 feature folders (only a pattern scan for dangerous sinks, direct fetches, links and tokens was done), `components/ui`, i18n completeness, e2e test quality.
- Production data and runtime statistics (`pg_stat_*`, slow-query logs). The unused-column and missing-index lists in Tasks J4/J8 are candidates until checked against real data.

## Definition of done (whole plan)

- [ ] Wave 0 checks done and recorded; exposed endpoints blocked; BFF path traversal confirmed safe or fixed.
- [ ] Public webhooks (SES/SNS bounce, WhatsApp, Razorpay) verify signatures cryptographically; staff password reset and role assignment cannot escalate privileges (R1, R2, R3).
- [ ] SSO login only for verified domains and bound IdP identities; support sessions need real tenant consent and a different approver; platform staff require 2FA.
- [ ] No tenant-table query returns rows without a tenant context (strict RLS on every tenant table, `FORCE` enabled, test-proven), RLS enforced by default in production, no client header can change it, no request-long transactions.
- [ ] The client IP is correct end to end (BFF -> backend); limiters and allow-lists cannot be spoofed.
- [ ] Impersonation and staff tokens are revocable; access tokens are revoked on suspend/password change; sockets use short-lived tickets.
- [ ] PBAC engine: null cases fixed, parity tests pass, enforced deny exists, cache invalidation is O(1) and tested.
- [ ] All timestamps are `timestamptz`; actor columns follow the convention; composite tenant FKs are declared in the schema; status columns are constrained.
- [ ] Departments, shifts, data scopes, hierarchy and assignments exist with real FKs and RLS; geo scoping uses soft references.
- [ ] A manager sees team data, an agent own/assigned, a regional head their geo, a supervisor department+shift, an auditor read-only with enforced export deny, and a member with no scope sees only own/assigned (scenario suite L3 green for shared and dedicated DBs).
- [ ] Create and update are separately grantable everywhere; every list/count/search/export endpoint of scoped modules uses `applyPolicyScope`.
- [ ] Frontend: capabilities-based permission gating, org/hierarchy/role/policy screens, generated API types, e2e coverage; CSP tightened; socket tickets.
- [ ] CI has image scan, SBOM, secret scan, SAST, a staging environment, destructive-migration guard; worker has a health check; Redis queue instance is `noeviction`.
- [ ] Docs, ADRs, ERD files and agent guidance files updated.

## Suggested PR order (summary)

Wave 0 -> 1A (D1 first) -> 1B (H4, I2, F3, 1.5, 1.1, 1.2, 1.3, 1.4) -> 1C -> 1D -> 1E -> 1F -> 1G -> 2A (J1, L1 first) -> 2B -> 3A -> 3B -> 3C -> 3D -> 4A (leads first, then module by module) -> 5A -> 6A -> 7A.
Inside a wave, security tasks that are small and independent (F1, F2, B1, C1, N1) can ship as soon as they are verified; the large ones (1.1, J1, L1) go to staging first.

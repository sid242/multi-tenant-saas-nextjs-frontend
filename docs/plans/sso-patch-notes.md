# SSO patch notes (F1, F2, F6, F9)

Date: 12 December 2026. Two patches: `sso-backend-fixes.patch` (backend, made on `8bae8f3`) and `sso-frontend-fixes.patch` (frontend, made on `f596a0c`). Both pass `git apply --check` on fresh clones of those commits. Apply with `git apply <patch>` from each repo root.

## What changed

**F1: SSO sessions are stamped SSO.**

- `sso.service.ts` now calls `createHandoff(..., 'SSO')`.
- New `sso.auth-method.ts` holds an allow-list (`SSO` only). `guards/tenant.ts` uses it in `enforceWorkspaceSso`, so after the 24-hour grace period only SSO sessions (issued after enforcement began) pass. Password and magic-link sessions are rejected, as intended.
- Side effect that helps: a workspace security policy with `allowedAuthMethods` that lists `SSO` but not `PASSWORD` no longer rejects SSO users.

**F2: break-glass and enforcement preconditions.**

- New route `PUT /tenants/:tenantId/sso/break-glass` with `{ enabled }`. Only an active workspace OWNER can turn it on or off, for their own membership. Audited as `SSO_BREAK_GLASS_UPDATED`.
- `GET /tenants/:tenantId/sso` now returns `breakGlassEnabled` for the caller.
- Switching enforcement from off to on (with status ACTIVE) now requires: the acting admin has completed an SSO sign-in to this workspace (an `UserSsoIdentity` row exists for them), and at least one active owner has break-glass on. Otherwise a `400 SSO_ENFORCEMENT_PRECONDITION` with a plain message. Workspaces that already enforce are not affected until enforcement is turned off and on again.
- Frontend: a "Owner break-glass access" switch above "Enforce Single Sign-On", plus a short hint on the enforce switch.

**F6: identity provider errors reach the user.**

- `oidcCallbackQueryDto` makes `code` optional. The state is consumed first, then an `error` callback is logged, audited, and the browser is redirected to `/login?error=sso_failed` on the browser host.
- Frontend: the login page now reads `?error=` and shows a message for `sso_failed` and `handoff_failed` (the latter was already being sent by the handoff route but never shown).

**F9: callback host and browser host are separate.**

- State now has `host` (API host, used for ACS and callback URLs) and `targetHost` (browser host, used for the handoff).
- `targetHost` comes from `x-client-host` and is accepted only if it equals the workspace's canonical host or the platform host. Otherwise it falls back to the old value.
- New optional env var `SSO_CALLBACK_HOST` sets the API's public host. If unset, the old behaviour (request `Host` header) is kept. **Set it if your API has its own domain**, and make sure the identity providers' registered ACS and redirect URLs use that host.

## Rollout notes

- Sessions issued before this change carry `PASSWORD`. In a workspace that already enforces SSO, those users must sign in again through SSO.
- If your API host differs from the app host, set `SSO_CALLBACK_HOST` before deploying, or the callback URLs stay as they are today.
- Owners of workspaces that want to enforce must now turn on break-glass first.

## Not in these patches

F3 (login CSRF binding), F4 (per-workspace enforcement), F5 (identity subject conflict), F7 (entitlement checks), F8, SCIM S1 to S4, and UI items U2, U3, U5 from `sso-login-fixes.md`.

## Checked

- Both patches apply to fresh clones.
- The new unit test `test/sso-auth-method.test.ts` passes.
- A TypeScript check of the changed backend files showed no errors in them. The check ran without `node_modules`, so imported package types were loose; treat it as a weak check.
- A syntax-only check of the changed frontend files passed.

## Not checked

- `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:integration` and the frontend tests were not run (no installs possible here).
- No real sign-in against an identity provider.
- No tests yet for: the guard with SSO and password tokens after the grace period, the enforcement preconditions, the break-glass route (non-owner refused, audit written), the OIDC error redirect, and `targetHost` selection. These should be added before merging.
- The new `SSO_BREAK_GLASS_UPDATED` action is not added to the OpenAPI docs (`src/docs/routes`) or to any list of audit action names, if one exists. The new route is not in the OpenAPI docs either. The repo's definition of done asks for that.
- `breakGlassEnabled` is a new response field; the frontend type allows it as optional.
- `getTenantSsoConfig` is only called from its controller and route in `src` and `test`; the new second parameter is optional.

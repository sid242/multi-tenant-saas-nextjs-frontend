# How to test the SSO module (SAML, OIDC, enforcement, SCIM)

Date: 12 December 2026. Based on the backend code plus the repo's own docs (`docs/engineering/SSO_IDENTITY_AND_ISOLATION.md`, `docs/runbooks/sso-outage.md`). Nothing here was run by me. Items marked **Unverified** come from general knowledge or a README, not from your code.

## 1. Short answer

There is no hosted "test mode" for enterprise SSO like Razorpay has. You test against a **test identity provider (IdP)**, which plays the role of a customer's Okta or Microsoft Entra. Three free options:

| Option                                                                      | Protocols     | Best for                                                                                                    |
| --------------------------------------------------------------------------- | ------------- | ----------------------------------------------------------------------------------------------------------- |
| Mock SAML (hosted at mocksaml.com, or Docker)                               | SAML only     | Fastest SAML test, no account needed                                                                        |
| Keycloak in Docker (local)                                                  | SAML and OIDC | Full local testing, no internet, you control users and claims                                               |
| A free developer tenant from a real provider (Okta, Microsoft Entra, Auth0) | SAML and OIDC | Final check with the real thing. **Unverified:** check each provider's current free developer sign-up terms |

Google OIDC is a poor choice for this module: `gmail.com` is on the personal-domain block list, so only Google Workspace domains would work.

## 2. What you need before the first test

| Need                                                             | Why                                                                                                                               | How to get it                                                                                                  |
| ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Running stack: Postgres, Redis, API, frontend                    | Login state lives in Redis; the handoff goes through the frontend                                                                 | `docker compose up -d`, `npm run db:migrate`, `npm run db:bootstrap` or `db:seed`, `npm run dev` in both repos |
| A workspace on a plan with the `sso.saml` entitlement            | `updateTenantSsoConfig` calls `assertQuota(..., 'sso.saml')`; the settings screen is disabled unless the plan key is `ENTERPRISE` | Use the platform staff "assign subscription" screen to give the test workspace ENTERPRISE (no payment needed)  |
| An owner or admin user with `tenants:update`                     | The SSO routes need it                                                                                                            | The seeded workspace owner                                                                                     |
| A claimed and **verified** email domain                          | Login, lookup and callback all require a verified domain; `allowedDomains` alone grants nothing                                   | See section 4 (DNS record or a dev-only SQL update)                                                            |
| An IdP with at least one test user whose email is on that domain | The user must come back with a verified email on the claimed domain                                                               | Section 3                                                                                                      |
| Reachable callback URLs                                          | The IdP sends the browser back to your API                                                                                        | Section 5                                                                                                      |

Environment values that matter (from `.env.example`): `APP_PROTOCOL=http`, `PLATFORM_HOST=localhost:3001`, `APP_BASE_DOMAIN`, `FRONTEND_URL`, `BFF_SHARED_SECRET`, and the frontend's `API_URL`. If you applied the SSO patch, also `SSO_CALLBACK_HOST` (the API's host, for example `localhost:3000`).

## 3. Set up a test identity provider

### Option A: Mock SAML (SAML only)

- Hosted: `https://mocksaml.com/` (the README says you can create your own namespace at `https://mocksaml.com/namespace/<any name>`).
- Local: `docker run -p 4000:4000 -e APP_URL="http://localhost:4000" -e ENTITY_ID="https://saml.example.com/entityid" -e PUBLIC_KEY="<base64>" -e PRIVATE_KEY="<base64>" boxyhq/mock-saml` (command from the BoxyHQ README; generate the keys as its `.env.example` describes).
- Default allowed emails are on `example.com` and `example.org` (`ALLOWED_EMAIL_DOMAINS` changes that). The login page accepts `?email=user@example.com` to prefill.
- **Unverified:** the exact page that shows the IdP SSO URL, entity ID and certificate. Look for a metadata link on the namespace page. You need those three values for the settings form.
- **Known risk from your code:** `node-saml` defaults require both the response and the assertion to be signed. If the mock signs only one, login fails with "SAML assertion invalid or signature verification failed". That is not necessarily a bug in your flow; try another IdP, or change `wantAuthnResponseSigned` deliberately.

### Option B: Keycloak (SAML and OIDC, local)

- **Unverified, check the Keycloak docs for your version:** `docker run -p 8080:8080 -e KC_BOOTSTRAP_ADMIN_USERNAME=admin -e KC_BOOTSTRAP_ADMIN_PASSWORD=admin quay.io/keycloak/keycloak start-dev`
- Create a realm, for example `test`. Create a user, set an email on your test domain, turn **Email verified** on (your OIDC code rejects `email_verified` that is not `true`), and set a password.
- OIDC client: confidential, standard flow on. Redirect URI is the callback URL from section 5. Copy the client ID and secret. Discovery URL: `http://localhost:8080/realms/test/.well-known/openid-configuration` (loopback HTTP is allowed outside production for `localhost` and `127.0.0.1` only, not for names like `host.docker.internal`).
- SAML client: client ID equals your SP entity ID (section 5), valid redirect URI equals the ACS URL, sign assertions on, NameID format persistent or email. IdP SSO URL and certificate come from the realm's SAML metadata.
- Your code compares the ID token issuer with `idpEntityId`, or with the discovery URL minus `/.well-known/openid-configuration`. For Keycloak that is `http://localhost:8080/realms/test`. Leave the issuer field empty unless it differs.

### Option C: A real provider's developer tenant

Create an app and copy the same values: SAML needs the SSO URL, entity ID and certificate; OIDC needs the discovery URL, client ID and client secret. Do this last, to confirm real-world behaviour (signing, NameID, claims).

## 4. Step by step: first successful login

1. **Give the workspace ENTERPRISE.** Platform staff screen "assign subscription", no payment needed.
2. **Claim the domain.** In Settings, SSO, domain section, claim your test domain (for Mock SAML that is `example.com`).
3. **Verify the domain.** Two ways:
   - Real domain you control: add a DNS TXT record named `_foundation-sso.<domain>` whose value is the challenge shown on screen, then press verify. This is the only supported way in production. You cannot do this for `example.com`.
   - Local development database only, never production: `UPDATE "TenantSsoDomain" SET "verifiedAt" = now() WHERE domain = 'example.com' AND "tenantId" = '<tenant id>';`
4. **Configure the provider** on the SSO settings form (provider type, URLs or discovery URL, client ID and secret, certificate). Add the claimed domain to the allowed list. Set status to Active, leave enforcement **off**.
5. **Run the test button.** For SAML it only checks the URL and certificate format; for OIDC it fetches and validates the discovery document. Neither proves a login works.
6. **Sign in.** Open the login page in a private window, type the test user's email, choose "Sign in with Enterprise SSO". You should land at the IdP, sign in, return to the app, and arrive in the workspace.
7. **Check what was created:** a new user (if JIT is on), a workspace member, a row in `UserSsoIdentity`, an `SSO_LOGIN_SUCCESS` security event, and a login event.

## 5. Callback URLs and where they come from

| Value             | Shape                                                                   |
| ----------------- | ----------------------------------------------------------------------- |
| SAML ACS URL      | `<protocol>://<api host>/api/v1/auth/sso/acs/<tenantId>`                |
| OIDC redirect URI | `<protocol>://<api host>/api/v1/auth/sso/callback/oidc/<tenantId>`      |
| SP entity ID      | `<SSO_SP_ENTITY_ID_BASE or protocol://PLATFORM_HOST>/sso/sp/<tenantId>` |
| SP metadata       | `<api host>/api/v1/auth/sso/metadata/<tenantId>`                        |

Things that catch people out:

- **The settings screen may show a different host from the one actually used.** `getTenantSsoConfig` builds the displayed URLs from `PLATFORM_HOST`, but `initiateSso` builds the real ones from the host of the request that reached the API. For the redirect URI you register at the IdP, copy it from the real authorization request: start a login and read `redirect_uri` in the address bar (OIDC) or the `AssertionConsumerServiceURL` (SAML).
- **Host problem (finding F9).** Through the Next.js layer, the API sees its own host, not the app's. Without the patch, the handoff after the callback fails if the API host differs from the app host. Apply `sso-backend-fixes.patch` and set `SSO_CALLBACK_HOST` before testing locally with separate ports.
- **SAML works with localhost even from a hosted IdP,** because the browser posts the response to the ACS URL; the IdP never calls your server. **OIDC** needs your API to reach the IdP's token endpoint, which is normal for any public IdP.
- Providers that call your server (SCIM provisioning from Okta or Entra) need a public URL: use a tunnel such as Cloudflare Tunnel or ngrok. **Unverified:** neither tool is set up in this repo.

## 6. Test matrix

| #   | Scenario                                 | How                                                                        | Expected                                                                                                   |
| --- | ---------------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 1   | SAML happy path                          | Section 4 with SAML                                                        | Lands in workspace; handoff cookie set                                                                     |
| 2   | OIDC happy path                          | Section 4 with OIDC                                                        | Same                                                                                                       |
| 3   | JIT creates a new user                   | Sign in with an email that has no account                                  | User, member (default role or `VIEWER`), identity link created                                             |
| 4   | JIT off                                  | Turn JIT off, sign in as a new email                                       | 403 "User is not provisioned"                                                                              |
| 5   | Existing member                          | Sign in as a user already in the workspace                                 | Logs in; identity link added on first login                                                                |
| 6   | Existing global user who is not a member | Create the account elsewhere, then SSO                                     | 403 "Accept a workspace invitation..."                                                                     |
| 7   | Domain not allowed                       | IdP returns an email on another domain                                     | 403 "not authorized for this workspace SSO"                                                                |
| 8   | Domain not verified                      | Clear the `verifiedAt` value                                               | Lookup says SSO unavailable; callback 403                                                                  |
| 9   | SAML replay                              | Capture the SAMLResponse POST (browser dev tools), send it again with curl | Rejected. The state is single-use, so you get 401 invalid or already-used state before the assertion check |
| 10  | State expired or reused                  | Wait over 10 minutes or reload the callback                                | 401 invalid, expired or already-used state                                                                 |
| 11  | OIDC email not verified                  | Turn off Email verified in Keycloak                                        | 401 "Email is not verified by OIDC provider"                                                               |
| 12  | OIDC audience wrong                      | Change the client ID in settings between initiate and callback             | 401 ID token verification failed                                                                           |
| 13  | IdP refuses (deny / cancel)              | Cancel at the IdP                                                          | With the patch, redirect to `/login?error=sso_failed` and a message; without it, a 400 JSON error          |
| 14  | Enforcement on                           | See section 7                                                              | Password and magic-link login blocked for the claimed domain                                               |
| 15  | Break-glass owner                        | See section 7                                                              | Owner can still use the password; event `SSO.BREAK_GLASS_BYPASS`                                           |
| 16  | Open redirect                            | Initiate with `returnTo=//evil.com` and `returnTo=https://evil.com`        | Ends at `/`                                                                                                |
| 17  | Subject change (F5)                      | Change the user's identity (new NameID or `sub`) and sign in               | Today: a database error (500). After the F5 fix: a clear 403                                               |
| 18  | Suspended member                         | Suspend the user in the workspace, then SSO                                | 403 at the identity step or handoff                                                                        |
| 19  | Rate limit                               | Call `/auth/sso/lookup` more than 20 times a minute                        | 429                                                                                                        |

## 7. Testing enforcement and the 24-hour grace period

1. With SSO active and working (section 4, step 6), switch enforcement on. With the patch, this needs: you have signed in through the IdP once, and an owner has break-glass on.
2. A password login for a user on the claimed domain should fail with `SSO_REQUIRED`, and the login page should offer the SSO button.
3. **Grace period:** the guard allows existing password sessions for 24 hours after `enforced_at`. To test the cut-off without waiting, local database only: `UPDATE tenant_sso_configs SET enforced_at = now() - interval '2 days' WHERE tenant_id = '<tenant id>';` Then call a workspace API with (a) a token from an SSO login and (b) a token from a password login (non-owner). Without the F1 fix, both fail. With it, only the password one fails.
4. **Break-glass without the patch:** `UPDATE "TenantMember" SET "ssoBypass" = true WHERE "tenantId" = '<tenant id>' AND "userId" = '<owner user id>';`
5. **Runbook warning:** the break-glass SQL in `docs/runbooks/sso-outage.md` uses `tenant_members` and a `"role"` column. The real table is `"TenantMember"` and its schema has no `role` column (roles are stored separately), so that statement would fail during an outage. The runbook also names callback paths (`/api/v1/sso/saml/callback`) that do not exist; the real ones are in section 5. Fix the runbook before you need it.

## 8. Testing SCIM

1. In Settings, SCIM tokens, create a token (shown once, prefix `scim_`).
2. Base URL: `<api host>/api/v1/scim/v2`. Try (use your API's port; `.env.example` shows `PORT=3000`):

```
curl -H "Authorization: Bearer scim_XXXX" http://localhost:3000/api/v1/scim/v2/ServiceProviderConfig
curl -H "Authorization: Bearer scim_XXXX" "http://localhost:3000/api/v1/scim/v2/Users?filter=userName%20eq%20%22a@example.com%22"
curl -X POST -H "Authorization: Bearer scim_XXXX" -H "Content-Type: application/json" \
  -d '{"schemas":["urn:ietf:params:scim:schemas:core:2.0:User"],"userName":"a@example.com","name":{"givenName":"A","familyName":"B"},"active":true}' \
  http://localhost:3000/api/v1/scim/v2/Users
curl -X PATCH -H "Authorization: Bearer scim_XXXX" -H "Content-Type: application/json" \
  -d '{"schemas":["urn:ietf:params:scim:api:messages:2.0:PatchOp"],"Operations":[{"op":"replace","path":"active","value":false}]}' \
  http://localhost:3000/api/v1/scim/v2/Users/<user id>
```

3. Check: the created member appears; `active:false` suspends the member and disconnects sockets; delete removes the membership; a wrong, revoked or expired token gets 401; an IP not in the allow list gets 403; the member limit stops creation; a downgraded plan returns the entitlement error.
4. Confirm the SCIM findings in `sso-login-fixes.md` (S1 to S3): create a user on a domain that is not verified, and send an unsupported filter.

## 9. Automated tests already in the repo

`test/sso-domain-identity.test.ts`, `sso-enforcement.test.ts`, `sso-enforcement-epoch.test.ts`, `sso-security.test.ts`, `sso-transport.test.ts`, `phase-09-scim-sso-unit.test.ts`. Run with `npm test` (some need Postgres and Redis). I did not run them. None of them mention `authMethod` (I searched), so the auth-method stamping bug (F1) is not covered; add a test for it.

## 10. Not verified

- I did not run the app, an IdP, or any command above.
- Mock SAML's metadata location, Keycloak's current Docker variables and every provider's free-tier terms are from READMEs or general knowledge.
- The exact SAML AuthnRequest your code sends was not captured.
- I did not check whether a dedicated-database workspace behaves differently in these tests: JIT is refused there, and members must be provisioned first.

Sources: [Ory MockSAML README](https://github.com/ory/mocksaml), [BoxyHQ Mock SAML](https://www.Github.com/boxyhq/mock-saml), [node-saml README](https://unpkg.com/@node-saml/node-saml@5.2.0/README.md).

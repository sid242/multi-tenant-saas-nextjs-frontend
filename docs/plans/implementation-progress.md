# Implementation progress

Updated: 30 November 2026. Source inputs: root `IMPLEMENTATION_PLAN.md`,
`DB_ERD_GUIDE.md` and all ten ERD diagrams. The consolidated plan spans both
repositories; new organisation capabilities depend on security and data work.

| Wave | Scope                                                | Status in this iteration | Required before completion                                                             |
| ---- | ---------------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------- |
| 0    | Validate findings and infrastructure assumptions     | In progress              | Deployment/RLS/database-role evidence and migration rehearsal                          |
| 1    | Security and isolation                               | In progress              | Complete SSO, safe-fetch, isolation, authentication, PBAC and other input-safety tasks |
| 2    | Data foundations                                     | Not started              | Compatible backend timestamp/actor migrations and API transition                       |
| 3    | Organisation modules                                 | Not started              | Backend contracts, then scoped departments/shifts/hierarchy/assignment UI              |
| 4–7  | Remaining rollout, performance, UI and documentation | Not started              | Complete prerequisites and each task's acceptance criteria from the source plan        |

## N1: BFF proxy boundary

Implemented:

- Reject empty, dot, traversal, slash, backslash, percent-encoded and control-character
  segments before credential selection or auth delegation.
- Verify that URL normalization preserves the encoded path and allow only known
  browser-facing resource prefixes. Server-only internal and SCIM resources are excluded.
- Enforce the one-megabyte cap while reading streamed request bodies, including
  requests without Content-Length; cancel oversized streams.
- Leave cookie issuance to dedicated authentication handlers; backend data
  responses cannot replace browser session cookies.
- Preserve UUID request IDs and replace other client values with generated UUIDs.
- Add regression coverage for unsafe paths, resource prefixes, streamed overflow,
  request IDs and backend cookie isolation; preserve existing platform/tenant
  credential-selection tests.

Deployment acceptance still requires raw-path requests through the actual ingress,
since it may normalize URLs before Next.js receives them. New resource modules
must explicitly join the proxy allowlist when their API is browser-facing.

## Companion backend changes

Email bounce/complaint callbacks now verify signed SNS messages or a configured
shared secret and attribute feedback by stored provider message ID plus recipient.
The backend progress document records remaining dedicated-database routing and
live SNS rehearsal work. The frontend does not expose webhook credentials.

The pulled backend error handler also needed a regression fix: generic errors
translate correctly while specific actionable error messages remain visible.

## Verification

- `npm run check`: passed (formatting, TypeScript, ESLint, 365 tests across 63 files).
- `npm run build`: passed using Turbopack outside the Windows sandbox, which
  otherwise prevents required junction creation.
- `git diff --check`: passed.

Validation also found duplicate imports in the pulled WhatsApp settings view;
removing the duplicates restored compilation without changing its behaviour.
No UI journey is claimed as tested by this security iteration, and no new
organisation screens or hospital-specific modules have been implemented.

## SSO continuation

| Capability                             | Status              | Details                                                                                                                                       |
| -------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Domain ownership settings              | Implemented         | Controlled one-field claim form, exact DNS TXT instructions, verified/pending status, retry and removal actions                               |
| Permission boundary                    | Implemented         | Domain settings are not mounted without tenant-update permission; backend independently checks authorization                                  |
| OIDC identity policy                   | Implemented         | Exact issuer configuration and an explicitly audited email-verification exception, using controlled inputs                                    |
| Verification UI tests                  | Passed              | Pending challenge, verified status and unauthorized rendering cases                                                                           |
| Backend contract                       | Implemented locally | Verified domain ownership, stable identity binding, strict email verification, protected IdP fetches, SCIM isolation and public API RLS units |
| Wider strict RLS and legacy migrations | Remaining           | Backend prerequisites and expand-contract rehearsal are still required                                                                        |
| Organisation screens                   | Not started         | Departments, shifts, member scopes, hierarchy and assignment UI follow validated backend contracts                                            |

The backend contains additive migrations 0068–0072. Existing active SSO deployments
must verify their email domains before adopting the new login checks. Live DNS,
SAML/OIDC provider and dedicated pre-provisioning acceptance remain staging work.
No full browser journey is claimed by the component/unit tests in this iteration.

## Next implementation order

1. Finish strict-RLS prerequisites and remaining foundation security contracts.
2. Rehearse legacy data/API migrations with compatible frontend schemas.
3. Implement organisation features using controlled forms, route constants and permission gates.

# Authorization re-review and PBAC registry

## Implementation status — 6 December 2026

| Finding                                       | Status                         | Details                                                                                                                                                                                                                                                           |
| --------------------------------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Invitation privilege escalation               | Implemented                    | Invitations check direct-role and group-role grantability before provisioning.                                                                                                                                                                                    |
| Typed condition validation                    | Partial                        | Operator, value shape, dynamic-reference compatibility and geo field types are checked. Table-backed attributes derive types from schema columns; variant-specific fields still need target-type validation and a saved-policy audit.                             |
| Saved policy review                           | Checked locally                | The primary database audit found no invalid policies among 98 checked; dedicated databases have not been audited.                                                                                                                                                 |
| Default policies                              | Implemented for new workspaces | Built-in non-owner roles receive baseline wildcard allows bounded by RBAC; replace them when narrower record scopes are needed. Existing workspaces are not backfilled.                                                                                           |
| Platform policy enforcement                   | Partial                        | Bound unconditional policies are enforced. Record-dependent platform policies fail closed; trusted target loading and list filtering remain open.                                                                                                                 |
| Table-backed registry                         | Partial                        | Resources now live beside their modules. Files, billing, audit and organization use schema-derived fields; analytics is explicitly synthetic. Legacy file visibility and department code remain as variant-specific fields pending a saved-policy audit.          |
| Explain access                                | Partial                        | Record-dependent policies are indicated as conditional; complete route-to-policy coverage and record-specific evaluation remain open.                                                                                                                             |
| Scope grants and cache invalidation           | Implemented                    | Primary scopes and geo descendant grants are checked, and department changes invalidate actor context.                                                                                                                                                            |
| Platform staff reactivation                   | Implemented                    | Role and effective permission grantability are checked before reactivation.                                                                                                                                                                                       |
| Policy, RolePolicy and GroupPolicy RLS        | Open                           | Tenant and platform policy queries now use scoped primary database roles. Migration 0111 and a manual activation script are prepared. FORCE RLS passed in an isolated local database. Production activation awaits old replica removal and target database audit. |
| Shared production RLS switch                  | Implemented                    | Tenant metadata cannot disable shared-database RLS in production.                                                                                                                                                                                                 |
| Organization screens and shift-hour semantics | Partial                        | Department/shift editing, delete confirmations, workspace geo access and include-children controls are added. Lead assignment integration is added with target policy checks; other record types remain open. Shift hours do not restrict access.                 |

Verification on the isolated main-based branches: frontend preflight passed (451 tests); backend preflight passed (861 tests, 2 skipped), including typechecks, lint, builds and the migration consistency check. The backend had 497 lint warnings and the frontend had 8. These checks cover the current staged implementation, not the remaining open work.

### 6 December 2026 follow-up

The remaining hand-written registry entries were moved beside their modules. Table-backed fields now derive types from Drizzle columns. Analytics remains a declared synthetic resource; file ownership retains the `createdByMemberId` policy alias. The organization page now offers department and shift editing, delete confirmations, a workspace geo access tab, an include-children choice for member geo scopes, and lead record assignments. Shift hours are explicitly described as schedules, not access windows.

The frontend `npm run check` passed (451 tests), as did `npm run format:check` and the production build. Backend typecheck, lint, build and migration consistency checks passed. In an isolated local Docker Compose environment, migration 0111, the full backend suite (864 passed, 2 skipped), and the saved-policy audit (15 checked, 0 invalid) passed. The RLS activation script enabled and forced RLS on all three policy tables in that disposable database; tenant and platform role smoke checks passed, followed by eight focused post-activation tests. This proves the local deployment sequence, not a production cutover. Production activation still requires the old API and worker replicas to be removed and the target database audited. Platform record-dependent policies, record-specific explain access, existing-workspace policy backfill, and assignment integration for other record types remain open.

Both authorization PR branches also include repository-wide Prettier formatting against their respective `main` bases. Separate, uncommitted homepage/blog changes in the original checkouts are not part of these PRs.

5 December 2026 · backend `72adba8`, frontend `ec32821`. Mostly code reading. The registry, validator and explain-access logic were run in small scripts. The test suite and typecheck were **not** run (packages are not installed here). Both repos are publicly readable, so limit who sees this.

## Verdict

**A big step forward, but not production-ready yet.** The folders match the proposed layout and most earlier role and department findings are fixed. One escalation path remains, and the PBAC registry needs a redesign.

## Fix first: inviting a member skips the grant rules (critical)

`addMemberToTenant` adds the new member to any `groupIds` supplied, checking only that the groups belong to the workspace. Anyone with `members:invite` (Admin has it) who passes the member policy can invite a second account of their own into a group that holds Owner or another strong role. For an ordinary role other than Member or Viewer, it also only asks for `roles:assign`, not that the caller holds that role's permissions.

**Fix:** run the same grant check used for group membership and role changes, then add a test for invite with `groupIds`.

## The PBAC registry

`modules/access/pbac/registry/pbac.registry.ts` is the **dictionary of what a policy may mention**: resources, actions, attributes and operators. Policy validation, the evaluator, the SQL compiler, capabilities and the policy form all read it. Without it, a policy could name anything.

**Should it be in code? Yes.** Each entry only works if code backs it with a column and a check. Policies themselves belong in the database, as they are now. The problem is that this file is typed by hand (about 940 lines) and nothing ties it to the tables or routes.

| Severity | Problem                                                                                                                                                                                                                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| High     | The validator ignores types. It accepts "starts with" on a true/false field, a single value for `$in`, `banana` as a state ID, and a department ID compared with `$eq` to the list `actor.departmentIds`. That last one never matches a record, so a deny written this way blocks nothing. |
| Medium   | 197 of 200 resource attributes are declared as `string`.                                                                                                                                                                                                                                   |
| Medium   | `actor.*` and `env.*` are offered as attributes, but a condition's left side must be `resource.*`. A rule on the user's role or IP address cannot be written.                                                                                                                              |
| Medium   | `actor.attributes.*` is accepted, but I found nothing that fills it.                                                                                                                                                                                                                       |
| Medium   | `billing:refund` and `roles:assign` are offered, but I found no PBAC check for either.                                                                                                                                                                                                     |
| Medium   | `billing.amountMinor` is not a column on invoices, so a policy using it empties the invoice list (allow) or blocks it (deny).                                                                                                                                                              |
| Low      | `access.catalogue.ts` uses `Object.keys` on the resource array, producing `0`, `1`, `2` instead of names. Nothing imports it yet.                                                                                                                                                          |

### Better design

Each module declares its own resource beside its table, and the registry only collects them:

```ts
// modules/leads/leads.resource.ts
export const leadResource = definePolicyResource({
  name: "leads",
  table: leads,
  attributes: ["createdByMemberId", "departmentScopeId", "status", "isConfidential"],
  actions: ["read", "create", "update", "delete", "reassign", "set_confidential"],
});
```

- Attribute names are checked against the table when compiling, and types come from the columns.
- Guards accept only declared resource and action names, so a typo fails the build.
- The validator checks that operator, field type and value shape agree.
- A test fails if a declared action has no enforcement.
- Save-time validation, single-record checks, list filtering and the UI all use this one definition.

## Earlier findings

| Finding                                                                             | Now                                                            |
| ----------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Owner through group binding or group membership                                     | Fixed on those two calls; invite path still open               |
| System roles editable                                                               | Fixed                                                          |
| Last Owner removed by expiry                                                        | Fixed for role changes                                         |
| Admin demotion, role changes without a transaction, platform scope                  | Fixed                                                          |
| No screen to edit a custom role                                                     | Added; not exercised                                           |
| Archived department still grants access                                             | Fixed                                                          |
| Child departments ignored                                                           | Now always included, even where `includeChildren` is false     |
| Member scopes without grant check or audit                                          | Partly fixed (below)                                           |
| Shift delete error, unknown geo IDs                                                 | Fixed                                                          |
| Shift hours unused, region modelled several ways                                    | Still open in what I checked                                   |
| Explain access ignores PBAC                                                         | Changed, now wrong in another way (below)                      |
| Platform policies never enforced                                                    | Still open                                                     |
| New workspaces get no default policies, so non-Owners are denied where PBAC applies | Still open                                                     |
| Dry run reports a matching deny condition as allowed                                | Still open; it also cannot set department, shift or geo values |

## Other open problems

| Severity | Problem                                                                                                                                                                                      |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Medium   | Explain access evaluates policies with no record. A valid "own records" allow shows as denied, and a permission with no policy at all still shows as allowed although the runtime denies it. |
| Medium   | The scope grant check ignores `includeChildren`, so geo access can be widened. Changing a member's primary department or shift skips the check entirely.                                     |
| Medium   | Creating or moving a department does not refresh cached access, which can stay stale for up to 5 minutes.                                                                                    |
| Medium   | Reactivating platform staff has no grant check: anyone with `platform_staff:update` can reactivate a suspended Super Admin.                                                                  |
| Medium   | `Policy`, `RolePolicy` and `GroupPolicy` have workspace IDs but no row-level security; only application filters separate them.                                                               |

## Areas not covered before

- **Platform roles and groups:** grant checks, Super Admin protection and password reset are solid, apart from reactivation above.
- **Row-level security:** all 63 registered workspace tables enable it in migrations. 30 other tables with a workspace ID rely on application filters. A per-workspace switch can turn it off, even in production.
- **Business module guards:** a text scan of 471 routes found 115 with no visible guard. Those I sampled were public, self-service or guarded by a helper. I did not check each one.
- **Organization screens:** no editing of departments or shifts, delete without confirmation, no workspace geo access screen, no "include children" choice, and the record assignment control is not used on any page.

## Order of work

1. Close the invite path.
2. Make the validator check types and value shapes, then review saved policies.
3. Decide on default policies and platform policy enforcement.
4. Move to per-module resource definitions, one module at a time.
5. Run typecheck and the full tests.

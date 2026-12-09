# Platform CI quality fixes — 8 December 2026

## Scope

These changes are limited to existing platform code. They do not add clinical foundation entities, workflows, APIs, screens, or schema.

## Backend patch

File: `backend-platform-ci-fixes.patch`

- Registers `BlogAuthorSlug`, `BlogPostMedia`, and the four `Faq*` tables as primary-database-only tables. Their schema definitions are explicitly platform-owned (`scope: primary`), so they must not be placed in the tenant registry.
- Updates the i18n tests to assert the current English and Hindi user-facing translations.
- Updates the observability test to assert the current safe `INTERNAL_ERROR` translation.

The latest backend CI run reported 885 passing, 4 failing, and 1 skipped test out of 890. These edits address the four reported failures. They have not yet been applied to GitHub or re-run.

## Frontend patch

File: `frontend-platform-ci-fixes.patch`

- Renders all three branding panels as Radix `TabsContent` children, force-mounted so every `aria-controls` reference resolves to an existing tab panel. The current implementation renders tab triggers without corresponding tab panels, causing the critical `aria-valid-attr-value` failure.
- Darkens the light-theme semantic success token from `oklch(0.5 0.14 155)` to `oklch(0.48 0.14 155)`. For the CI-reported foreground/background pair, the calculated contrast improves from about 4.42:1 to 4.79:1.

The latest paired accessibility run had six failing scenarios: four branding-settings scenarios from the missing tab-panel relationship and two platform-console scenarios from the success badge contrast. These edits target both reported causes. They have not yet been applied or re-run.

## Still open

- The frontend design-token gate reports 97 regressions. Most are intentional palette literals in tenant theme presets and visual preview/asset surfaces, but the exact findings still need to be reviewed and represented as narrow, documented baseline exceptions. Do not bulk-disable the checker or replace tenant-customizable colors with generic tokens.
- After applying the patches, rerun the backend unit/integration suite and the frontend typecheck, lint, design-token check, tests, build, and paired accessibility suite. The design-token gate remains unresolved by these two patches.

## Application

Apply each patch from the root of its own repository:

```bash
# In sid242/nodejs-backend
 git apply backend-platform-ci-fixes.patch

# In sid242/nextjs-frontend
 git apply frontend-platform-ci-fixes.patch
```

Review the diffs before committing. Do not apply either patch to a different repository.

## Repository write limitation

The GitHub connector rejected feature-branch creation with HTTP 403 (`Resource not accessible by integration`). No repository files were changed, no commit or pull request was created, and no changes were made to `main`.

---
name: run-verification
description: Run targeted Next.js frontend checks or required final quality gates, and diagnose lint, type, test, design token or build failures with bounded output.
---

# Frontend verification workflow

Read package.json scripts before running commands. Use local installed tools; do not auto-install packages. Apply bounded-debugging for failures.

## Targeted first

- Formatting: use installed Prettier --check or --write only on explicitly changed files; never npm run format or lint:fix over the entire repo for a scoped change.
- ESLint: use the installed eslint executable with explicit changed paths. Unit tests: npm test -- src/path/to/affected.test.ts (replace with real path). Typecheck when a type/interface changes. Use npm run lint:hrefs for route/navigation work and npm run lint:design-tokens for styling changes.
- For changed browser/auth/UI flows run only the relevant existing Playwright spec with configured local test services, e.g. npm run test:e2e -- e2e/foundation-flow.e2e.ts when applicable. Read playwright.config.ts first.

## Final checkpoint

- npm run check currently runs typecheck, lint, lint:design-tokens and Vitest; it does not run Prettier, href lint or production build. Run required formatting/href checks separately and npm run build for major, routing, SSR or build-affecting changes (npm run preflight includes check and build). Keep the repository's required final verification gate for application code.
- Instruction/skill-only changes: review Markdown, YAML frontmatter and paths; no application build is needed.
- Do not repeatedly run a successful full check. After a failure inspect the first error, fix only in scope, rerun the affected check and complete the remaining required gates. Capture large output in temporary files and preserve exit status. No watch loops, mass autofixes, snapshot regeneration or disabling checks.
- Report commands actually run, exit status, failures, skipped checks and reasons. Missing services or tooling are blockers, not passing results.

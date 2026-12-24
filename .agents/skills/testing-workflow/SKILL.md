---
name: testing-workflow
description: >-
  Vitest unit/component testing (jsdom + createRoot) and Playwright E2E/accessibility testing
  patterns for Next.js App Router. Covers mocking, error-path assertions, and targeted test runs.
license: MIT
---

# Frontend Testing Workflow (Vitest + Playwright)

Adapted with patterns from `vitest-skill` (`LambdaTest/agent-skills`, MIT) and `e2e-testing-patterns` (`rmyndharis/antigravity-skills`, MIT) via `sickn33/agentic-awesome-skills`.

---

## 1. Targeted Vitest Runs First

Run only the affected spec while iterating, then run `npm run check` once at the final checkpoint:

```bash
npx vitest run src/path/to/file.test.ts
npx vitest run src/path/to/component.test.tsx
```

---

## 2. Unit & React Component Patterns (Vitest + jsdom)

- For browser/DOM component tests, add `// @vitest-environment jsdom` at line 1 and set `(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;`.
- Mount components with React 19 `createRoot` inside `act(...)` and clean up `container.remove()` + `document.body.innerHTML = ""` in `afterEach`.
- Use `vi.mock(...)` / `vi.hoisted(...)` for Next.js navigation (`next/navigation`), `server-only`, or API boundaries (`@/lib/server/backend`).
- **Always test failure & edge paths**: assert inline error alerts, preserved form values on rejected mutations, Zod validation failures, and `vi.useRealTimers()` cleanup when using fake timers.

---

## 3. Playwright E2E & Accessibility Patterns

- Read `playwright.config.ts` and target only the affected spec:
  ```bash
  npm run test:e2e -- e2e/foundation-flow.e2e.ts
  ```
- Prefer semantic locators (`getByRole`, `getByLabel`, `getByText`) over brittle CSS selectors.
- Assert visible error alerts (`getByRole("alert")`) and deny states explicitly rather than inferring success from missing text.
- Preserve existing accessible button/link labels when refactoring UI so E2E and `@axe-core/playwright` WCAG 2.1 AA checks continue to pass without weakening assertions.
- Never mask flaky tests with arbitrary `waitForTimeout`; wait for explicit network responses or visible state transitions.

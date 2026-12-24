# AGENTS.md — Next.js Frontend Foundation Guidelines

Welcome agent! This file defines the core architecture, operational constraints, coding conventions, and verification procedures for the **Next.js Scalable Frontend Foundation**. Follow these rules whenever modifying or extending this codebase.

---

## 0. AI Agent execution and context discipline

Applies to **all AI agents** (Codex, Gemini/Antigravity, Claude Code, Copilot, Cursor, etc.). Every task starts here:

- Start with the requested outcome and acceptance criteria. Use a short plan for nontrivial work; keep one feature or phase per session. Do not turn a fix into an audit or redesign.
- Route the task using **Section 8 (Repository Skills)** first: load only the applicable `.agents/skills/<skill>/SKILL.md` body and relevant `.agents/rules/` sections on demand. Do not preload every skill, plan, or standard. Existing engineering/security requirements remain mandatory. Use installed tool versions and package scripts as the source of truth.
- Use one agent by default. Delegate only when explicitly authorized; at most two concurrent subagents, no recursive delegation, disjoint scopes, concise file/line findings, and stop completed or stuck agents.
- Inspect git status/diff before editing; preserve user changes. Search narrowly with rg and read only relevant ranges, neighboring implementations, and applicable rules/skills. Do not dump the repository, lockfiles, generated artifacts, dependencies, migration snapshots, logs or secret files. Inspect large files only when directly relevant; never print secrets.
- Keep tool output bounded: prefer summaries, first relevant errors and last 40–60 lines; aim for at most 2,000–3,000 tokens per tool result. Store long logs outside the repository, preserve exit codes, and inspect additional excerpts only if needed.
- Do not repeat an unchanged failing command. After the initial failure allow at most two evidence-driven retries for the same operation. After three distinct unsuccessful approaches stop and report the blocker. Avoid indefinite polling, watch processes and unbounded commands.
- Test the smallest affected surface first. Run required full gates once at the final meaningful checkpoint, not after every edit. Rerun only failed or affected checks after a fix and complete any remaining required gates. Never silence tests, weaken authorization, or fix unrelated failures to obtain a green result.
- If context grows or work spans phases, produce a short handoff: goal, decisions, changed files, validation, blockers and next step. Recommend a fresh session or compaction. Do not create tracking files unless requested. Stop when acceptance criteria are met.
- No dependency upgrades, broad autofixes, destructive database commands, production operations, unrelated refactors, commits or pushes unless authorized. Use existing local tooling; no unnecessary MCP servers or web lookups.
- Finish with changes, files, actual validation outcomes and remaining blockers. Do not dump code or repeat logs. These are behavioral limits, not hard CLI token or spend caps.

---

## 1. Tech Stack Overview

See `package.json` for exact installed dependency and tooling versions.

- **Framework**: Next.js (App Router with Turbopack, standalone output)
- **Language**: TypeScript (strict mode, `noUncheckedIndexedAccess`)
- **Styling**: Tailwind CSS with OKLCH theme variables and inline `@theme`
- **UI Components**: Radix UI primitives + shadcn/ui design tokens
- **Data Fetching**: TanStack Query + Axios (client) / `backendFetch` (server)
- **Client State**: Zustand (UI state only)
- **Forms & Validation**: React Hook Form + Zod
- **Realtime**: Socket.IO client
- **Testing**: Vitest & Playwright
- **Tooling**: ESLint (flat config), Prettier, Husky, lint-staged, Commitlint

---

## 2. Architecture & Boundary Rules (CRITICAL)

The codebase enforces strict **downward-only dependencies** through ESLint rules in `eslint.config.mjs`:

```text
src/app (routes)
  └── src/features (vertical slices)
        └── src/components (organisms -> molecules -> ui)
              └── src/lib & src/config
```

### Boundary Constraints:

1. **No Deep Feature Imports**:
   - Callers outside a feature MUST import only from the feature's public barrel: `@/features/<feature-name>`.
   - Never import internal paths like `@/features/<name>/queries` or `@/features/<name>/components/...`.
2. **Downward Imports Only**:
   - `components/`, `lib/`, and `config/` are lower layers and must **never** import from `features/` or `app/`.
   - When an organism needs feature UI, use slots or render props (e.g., `AppShell`'s `userMenu` slot).
   - `features/` must **never** import from `app/`.
3. **Atomic UI Hierarchy**:
   - `components/ui/` (atoms) must never import from molecules or organisms.
   - `components/molecules/` must never import from organisms.
4. **Client vs Server Code Separation**:
   - Client code (`src/lib/api/http.ts`) uses Axios and imports `client-only`. It must **never** be imported or executed in Server Components.
   - Server code (`src/lib/server/backend.ts`) uses `backendFetch` (Next's native `fetch`) and imports `server-only`.
   - In Next.js 16, request interception and routing gates live in `src/proxy.ts` (renamed from `middleware.ts`).

---

## 3. The Feature Module Pattern

Every capability in `src/features/<feature-name>/` should adhere to this uniform structure:

```text
src/features/<feature-name>/
├── api.ts              # Plain async functions returning data with AbortSignal support
├── keys.ts             # TanStack Query key factory objects (safe for server prefetch)
├── queries.ts          # queryOptions() factories + custom useQuery / useMutation hooks
├── schemas.ts          # Zod validation schemas & inferred TypeScript types
├── server.ts           # (Optional) Server-only prefetch functions for SSR hydration
├── components/         # Feature-specific components (tables, forms, dialogs, badges)
└── index.ts            # Public API: explicitly re-exports what routes need
```

### Data Layer Rules:

See `scaffold-feature` for full templates. Every feature data layer must preserve:

- **`api.ts`**: Pure typed async API functions with `AbortSignal` support and no React dependencies.
- **`keys.ts`**: Framework-independent TanStack Query key factories, scoped to the active tenant/user where appropriate.
- **`queries.ts`**: Reusable `queryOptions()` factories (usable by both server prefetch and client hooks) and custom `useQuery` / `useMutation` hooks.
- **Server/Client Boundaries**: Keep server prefetching in `server.ts` (`server-only`) and client HTTP calls in `api.ts` (`client-only`).

---

## 4. Coding Conventions & Best Practices

- **Formatting**:
  - Format only explicitly changed files using the installed Prettier (`npx prettier --write <files>`); do not run whole-repository `npm run format` or `npm run lint:fix` for a scoped change.
  - Double quotes (`"`), semicolons (`;`), 2 spaces indent, trailing commas (`"all"`), max print width 100.
- **Naming Conventions**:
  - Files & directories: `kebab-case.ts`, `kebab-case.tsx`
  - React Components: `PascalCase`
  - Hooks: `camelCase` starting with `use...`
  - Schema objects: `camelCase` ending in `...Schema` (e.g., `loginSchema`)
- **Error Handling**:
  - All client HTTP errors are mapped to `ApiError { status, code, message, details, requestId, retryAfter }`.
  - Use `getErrorMessage(error)` to display user-facing errors without leaking internal stack traces.
- **Defensive Programming & Null Safety**:
  - Always use optional chaining (`?.`) when accessing properties from objects or calling operations on arrays (e.g., `obj?.prop`, `arr?.map(...)`, `arr?.length`, `e?.target?.value`).
- **React Imports**:
  - Do NOT use `import * as React from "react"` or namespace calls like `React.useState`, `React.useRef`, `React.Fragment`.
  - Always use named imports and explicit type imports directly: `import { useState, useRef, Fragment, type ReactNode, type Ref } from "react"`.
- **Environment Variables**:
  - Server environment variables are defined with Zod schema in `src/lib/server/env.ts` (`getEnv()`).
  - No secrets in `NEXT_PUBLIC_*` variables.
- **Permission-Driven UI Rendering & RBAC Gating**:
  - **Zero-Exposure Policy**: Never render navigation items, pages, or actionable controls (buttons for create, edit, delete, suspend, invite, etc.) if the caller lacks the required permission.
  - **Navigation**: Sidebar/topbar items must be filtered using `hasPlatformPermission(staff, item.permission)` on platform surfaces and `hasTenantPermission(permissions, item.permission)` on tenant surfaces.
  - **Route Gates**: Wrap entire page bodies with `<PlatformPermissionGate permission={...} />` or `<TenantPermissionGate permission={...} />` to render an accessible "Access Restricted" state on unauthorized direct URL navigation.
  - **Action Controls**: Use `hideInsteadOfBanner` on gates to hide unauthorized action buttons, or disable mutating form controls.
  - **BFF Route Classification**: In `src/app/api/proxy/[...path]/route.ts`, map all platform-scoped routes (including `/plans/platform*`) to `PLATFORM_STAFF_COOKIE`. Route 401s on platform surfaces directly to `/platform/login` without triggering tenant refresh tokens.
- **Tailwind CSS v4 Continuous Scale & BrixUI Foundation Standards**:
  - **Zero Arbitrary Pixel Policy**: Tailwind CSS v4 supports a continuous numeric scale where any integer multiple of `0.25rem` (4px) or half-step (`0.125rem` = 2px) is a native class. Never write arbitrary bracket pixels when a native utility exists:
    - Write `w-45 min-w-40` instead of `w-[180px] min-w-[160px]`.
    - Write `w-24 min-w-24` (or `w-22.5 min-w-22.5`) instead of `w-[90px] min-w-[90px]`.
    - Write `min-h-100` instead of `min-h-[400px]`, `min-h-90` instead of `min-h-[360px]`, `min-h-120` instead of `min-h-[480px]`.
    - Write `max-h-175` instead of `max-h-[700px]`, `max-h-150` instead of `max-h-[600px]`.
    - Write `rounded-4xl` instead of `rounded-[32px]`, `rounded-2xl` instead of `rounded-[16px]`.
  - Reserve arbitrary bracket syntax (`[...]`) strictly for values that are not divisible by 4px/2px or dynamic CSS functions (`calc(...)`).
  - **BrixUI Design Tokens & Foundations**: Follow the BrixUI multi-brand guidelines in `.agents/rules/brix-design-foundation.md` and `.agents/skills/design-system/SKILL.md` (12-column responsive layout, 40px `h-10 rounded-xl` default inputs/triggers, sub-pixel `border-border/80`, `shadow-xs` elevated surfaces, and `text-balance` headings).
- **Platform Control Plane & Dashboards**:
  - The central platform command center is mounted at `/platform/dashboard` via `PlatformDashboard`, displaying key workspace aggregates, active staff counters, subscription tiers, infrastructure health indicators, and live operator audit actions.
  - The customer tenant dashboard combines `DashboardWidgets` (real-time team capacity progress bar, subscription tier status) and `DashboardQuickActions` (immediate shortcuts to invite members, upload assets, brand styling, and audit logs).
- **Seat Quotas & Member Invitation UX**:
  - Member invitation workflows (`InviteMemberDialog`) must strictly enforce seat limits. When `remainingSeats <= 0`, disable invitations and display an upgrade warning banner directing to `/settings/billing`.
  - Display non-blocking capacity warnings when remaining seats are low (`<= 2`).
  - Team members list (`TeamMembersList`) supports multi-tab status filtering (**All**, **Active**, **Pending Invites**, **Suspended**) and resend invite actions.
- **Cohesive State Grouping (No Fragmented States)**:
  - Do NOT create separate individual `useState` hooks for properties of the same logical domain.
  - Group table pagination (`{ page, pageSize }`), table filters (`{ search, category, status }`), and sorting (`{ sortBy, sortOrder }`) into cohesive state objects.
  - Group modal operations (`{ isOpen, item, email, phone, step }`) into a single state object instead of maintaining separate open flags, entity pointers, and temporary form inputs. See `.agents/rules/cohesive-state.md`.
- **Form & Molecule Component Architecture (Folder-Based Colocation)**:
  - Never create standalone, monolithic component files for form controls or complex inputs (e.g. do not create loose `phone-input.tsx`).
  - Always create a dedicated folder under `src/components/molecules/forms/<control-name>/` (e.g. `phone-input/`, `input/`, `checkbox/`) with the following strict colocation pattern:
    ```text
    src/components/molecules/forms/<control-name>/
    ├── controlled-<control-name>.tsx  # Pure controlled UI component (value, onChange, disabled, error)
    ├── form-<control-name>.tsx        # React Hook Form integration (consumes Control / FormWrapper)
    ├── <control-name>.constants.ts    # PURE static data: option arrays, regex patterns, lookup tables (NO FUNCTIONS)
    ├── <control-name>.utils.ts        # Pure utility functions: formatters, parsers, extractors, validators
    ├── form-<control-name>.test.ts    # Colocated unit tests for component & form integration
    └── index.ts                       # Public barrel export
    ```
  - **Strict Constants vs Utilities Boundary**: `*.constants.ts` files must contain **only** static declarations and objects (`as const`). They must **never** contain executable functions or business logic. All helper functions must live in `*.utils.ts`.
- **Mandatory FormWrapper & Controlled Components (Zero Fragmented Form State)**:
  - For ALL form inputs, creation, updating, or data mutation workflows, **MUST** use `FormWrapper` from `@/components/molecules/forms` wired with `useForm` and `zodResolver`.
  - **MUST** use controlled components from `@/components/molecules/forms` (`ControlledInput`, `ControlledSelect`, `ControlledSwitch`, `ControlledCheckbox`, `ControlledTextarea`, `ControlledPhoneInput`, `ControlledRadioGroup`).
  - **FORBIDDEN**: Using raw `<input>`, `<Select>`, or unintegrated UI components with a web of separate `useState` hooks for form mutations.
  - **FORBIDDEN**: Writing manual `<form onSubmit={handleSubmit}>` without `FormWrapper`.
  - **FORBIDDEN**: Using arbitrary `setTimeout` for form submissions, async mutations, or post-login/invite redirections. Always execute post-mutation routing and cache resets immediately and deterministically using async/await promises (`await mutateAsync(...)`, followed by `resetAllStores()` and `router.replace(...)`). Never introduce arbitrary delays.
- **Page vs Dialog Invariant (The 4-5 Field Threshold)**:
  - **Dialog / Modal IS STRICTLY FOR <= 4 FIELDS**: Modals (`Dialog`, `Sheet`) are reserved strictly for quick lightweight operations with 4 or fewer fields (confirmation prompts, quick status toggles, change password with 3 fields, invite member with 3 fields).
  - **Dedicated Page REQUIRED FOR > 4-5 FIELDS**: If any form for creating, changing, or updating has **more than 4-5 fields**, it **MUST NEVER** be implemented as a Dialog modal. It **MUST** be implemented as a dedicated full-screen page route (`/new` or `/[id]/edit`) using `<Resource>FormPage` (`*-form-page.tsx`), featuring a top back button (`ArrowLeft`), page title & description, responsive layout, Card section grouping, and standard Cancel/Submit buttons. See `.agents/rules/forms-and-mutations.md`.
- **Centralized Route Constants Invariant (`src/config/routes.ts`)**:
  - Whenever creating any new page or modifying an existing route, **MUST** register the route in `src/config/routes.ts` (`ROUTES.AUTH`, `ROUTES.PLATFORM`, or `ROUTES.TENANT_PATHS`).
  - **FORBIDDEN**: Hardcoding raw route path string literals (e.g., `"/platform/..."`, `"/login"`, `"/w/:slug/..."`) directly inside components, links, redirects, or navigation bars. Always import and consume from `@/config/routes`.
  - Dynamic parameter paths must define builder functions (e.g. `TENANT_DETAIL: (id: string) => \`/platform/tenants/\${id}\``).
  - See `.agents/rules/route-constants.md`.

---

## 5. Verification commands

Start with affected-file checks and targeted Vitest tests. For application changes run the required final verification once at the meaningful checkpoint: `npm run check` (typecheck, lint, design-token check and Vitest), separate formatting checks on changed files, `npm run lint:hrefs` for route work, and `npm run build` for major or build-affecting changes. Use `npm run preflight` for check + build when appropriate. Run affected Playwright specs for changed browser/security flows. Inspect `package.json` for current commands.

For instruction/skill-only edits, review Markdown, frontmatter, paths and the scoped diff; no application build is needed. See `run-verification` for the detailed workflow.

---

## 6. Commit Convention

All commit messages are validated by Commitlint:

- Format: `<type>(<optional scope>): <description>`
- Allowed types: `feat`, `fix`, `chore`, `docs`, `refactor`, `perf`, `test`, `build`, `ci`, `revert`
- Example: `feat(files): add drag-and-drop batch upload component`

---

## 7. Code Quality & Engineering Standards Compliance

All frontend development must adhere to the engineering standards codified in:

- `.agents/rules/code-quality-and-engineering-standards.md`
- `docs/standards/FRONTEND_STANDARDS.md`
- `docs/standards/ENGINEERING_STANDARDS.md`
- `docs/standards/DEPENDENCY_AND_TOOLING_POLICY.md`
- `docs/standards/REFACTOR_ROADMAP.md`

Key rules:

- **Zero `any`**: Never introduce `any` or `as any`. Parse boundaries with Zod schemas.
- **Common Components, Utilities & DRY**: Strictly follow `.agents/rules/common-components-and-dry.md` — always use `<Typography>` instead of raw `<h1>`–`<h6>`/`<p>` for UI text, `ResponsiveFilterChips`/`DataTable`/`EmptyState`/`ErrorState`/`StatusBadge`/`FormWrapper`, and centralized utilities (`@/lib/format`, `@/lib/storage`, `@/config/routes`, `@/lib/api/errors`) instead of duplicating helpers.
- **Strict downward layering**: Never import deep into feature internals; lower layers never import upper layers.
- **RSC default**: Default to React Server Components; keep client boundaries low and narrow.
- **State segregation**: Server data stays in TanStack Query; Zustand is only for client-owned UI state.
- **Defensive null handling**: Use `??` to preserve legitimate `0` and empty strings.

---

## 8. Repository Skills

Load the relevant skill body only when the task matches:

| Skill                              | Use for                                         |
| ---------------------------------- | ----------------------------------------------- |
| `design-system`                    | BrixUI, Tailwind and UI patterns                |
| `anti-slop-ui`                     | High-craft SaaS UI, mobile ergonomics & polish  |
| `animation-and-3d`                 | GSAP ScrollTrigger & Three.js WebGL scenes      |
| `token-efficient-workflow`         | Lean search, sliced reads & targeted checks     |
| `scaffold-feature`                 | New feature slices                              |
| `scaffold-bff-route`               | Next.js BFF routes                              |
| `verify-platform-and-tenant-flows` | Cross-repository authentication and integration |
| `run-verification`                 | Tests, lint, build and final gates              |
| `testing-workflow`                 | Vitest jsdom & Playwright E2E test patterns     |
| `bounded-debugging`                | Focused failure investigation                   |
| `tenant-session-and-cache-review`  | Tenant cache, session and permissions           |
| `api-contract-review`              | BFF/API compatibility                           |

### Task-to-Skill Routing (Where Every Task Starts)

| Task type                 | Primary skill                         | Additional skill only when relevant      |
| ------------------------- | ------------------------------------- | ---------------------------------------- |
| Frontend UI feature       | `scaffold-feature` or `design-system` | `run-verification`                       |
| BFF proxy / API route     | `scaffold-bff-route`                  | `api-contract-review`                    |
| Session / tenant switch   | `tenant-session-and-cache-review`     | `verify-platform-and-tenant-flows`       |
| API contract change       | `api-contract-review`                 | `scaffold-feature` or `run-verification` |
| Any failing test or build | `bounded-debugging`                   | `run-verification`                       |

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

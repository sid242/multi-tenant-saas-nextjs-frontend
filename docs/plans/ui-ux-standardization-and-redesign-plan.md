# UI/UX Standardization, Theme Architecture & Phase-Wise Redesign Plan

**Scope**: Paired cross-repository improvement plan across **`nodejs-backend`** (`D:\Project\nodejs-backend`) and **`nextjs-frontend`** (`D:\Project\nextjs-frontend`)
**Target Standard**: Industry-grade B2B SaaS UX (Linear / Vercel / Stripe / BrixUI elevated minimalism), WCAG 2.1 AA accessibility, strict multi-tenant white-labeling, and 100% component & token reusability
**Status**: Phase 0 started in the frontend. `npm run lint:design-tokens` checks current source against the initial inventory in `scripts/design-tokens-baseline.txt` locally and in CI. Run `node scripts/check-design-tokens.mjs --inventory` to list current findings. Each baseline entry records the file, rule, token, and occurrence count. Remove corresponding entries or reduce counts as styling is migrated. Browser screenshots, axe coverage, and the backend contract audit are the next Phase 0 deliverables.

**Phase 1 frontend progress**: Added shared semantic, focus, and chart tokens. Tenant branding computes readable foregrounds and dark-mode defaults. The six supported fonts are bundled with the application. Core controls and surfaces now use the shared size, radius, and elevation styles.

**Phase 2 frontend progress**: The tenant and platform consoles share the responsive shell. The platform command palette searches permission-filtered pages and actions, and the tenant palette uses the existing search API. Both support grouped results, keyboard selection, and recent queries. Shared status, restricted-access, and error states are in use. Platform entity search, expanded tenant search adapters, and the remaining reusable components are follow-up work.

**Phase 3 frontend progress**: Tenant sign-in copy uses the configured primary foreground, with cover art displayed separately. The workspace selector has search, plan labels, and launch feedback. Settings navigation is grouped and adapts to narrow screens. Branding shows live primary and accent text contrast results.

**Phase 4 frontend progress**: The member directory uses semantic status badges. Reporting hierarchy branches can be searched and collapsed, show direct-report counts, and use a validated manager assignment form.

**Phase 5 frontend progress**: CRM now uses a shared table with stage filters, server-side pagination, and separate loading, empty, error, and restricted states. Lead deletion uses an accessible confirmation dialog and checks both workspace and record permissions. Pipeline summaries and the broader billing, files, analytics, audit, and privacy redesigns remain follow-up work.

**Paired implementation update**: The backend and frontend branches now cover expanded workspace search, policy-scoped platform search, onboarding step estimates, organization metrics, lead totals grouped by currency, daily analytics, and audit metadata change counts. Branding updates validate CSS radius values against the supported syntax. The frontend adds a shared KPI card, chart card, and resource form grid, adapts the access simulator to the validated form pattern, and uses the shared payment table and invoice drawer. [Companion backend PR #49](https://github.com/sid242/nodejs-backend/pull/49)

**Remaining Phase 1–5 work**: The full primitive and component inventory, complete branding studio decomposition, several sign-in and team management refinements, and the broader billing, audit, file, and privacy redesigns still require work. The backend department and shift lists accept search and pagination, and the organization screen still uses its existing full-list controls. The optional pipeline board and the paired screenshot and axe baselines also remain open.

---

**Phase 6 frontend progress**: Added a cursor-paginated tenant notification inbox with All, Unread and Archived filters, mark-read/archive controls, realtime refresh, retry and restricted states, and links from the notification bell. The bell now uses semantic status colors. WhatsApp sections use permission-filtered vertical navigation grouped into Operations and Assets & Setup. Platform notifications, chat grouping/lightbox, email studio/diff, support and developer table migrations, and announcement refinements remain open.

**Phase 7 frontend progress**: Blog management now offers list/grid layouts, editorial status badges, loading skeletons, retry and empty states. Public articles have a reading-time pill, responsive cover, sticky section navigation, reading progress and copy-link feedback. The unified platform shell was delivered earlier; dashboard aggregation, platform table migrations, inspector tabs and marketing/pricing refinements remain open. No new backend contracts are assumed by this increment. Browser and paired accessibility verification remain outstanding.

### Current branch implementation update (2026-12-08)

Both `nextjs-frontend` (`jigar_dev`, PR #40) and `nodejs-backend` (`jigar_dev`, PR #49) now include the remaining Phase 0–7 deliverables:

- **Backend (`nodejs-backend`)**:
  - Policy-scoped aggregated platform operations summary (`GET /api/v1/platform/metrics/summary` via `platform-summary.service.ts` / `platform-summary.repository.ts` / `platform-read-scope.ts`) returning workspace status counts, staff/plan/support-session totals, recent audit events, and database operations scoped to the caller's role & PBAC policies.
  - Platform staff notifications database schema & migration (`drizzle/0112_naive_lorna_dane.sql`, `StaffNotification`), API endpoints (`GET/POST /api/v1/platform/notifications*`), and live Socket.IO delivery (`emitToStaff`) on support-access approval.
  - Policy-scoped WhatsApp inbox unread counter (`GET /api/v1/whatsapp/overview`), webhook delivery retry/filtering improvements, OpenAPI docs (`src/docs/routes/*.docs.ts`) + updated `openapi.json`, and integration tests (`test/integration/redesign-platform.integration.test.ts`).
- **Frontend (`nextjs-frontend`)**:
  - **Phase 0**: Desktop (`1440×900`) & mobile (`390×844`) Light/Dark Playwright visual baselines (`e2e/visual-baseline.e2e.ts`, 32 snapshots in `e2e/visual-baseline.e2e.ts-snapshots/`), `@axe-core/playwright` WCAG 2.1 AA gate, and CI workflow (`.github/workflows/ui-accessibility.yml`).
  - **Phase 1–2**: Completed `DataTable` sorting, bulk-selection bar, and mobile card layout (`data-table.tsx`, `data-table.test.tsx`); migrated remaining custom tables including SCIM bearer tokens (`tenant-sso-card.tsx`); added unsaved-changes guard and sticky footer to `ResourceFormLayout`; zero design-token regressions (`scripts/check-design-tokens.mjs`).
  - **Phase 3**: Segmented 6-slot OTP input (`otp-input/`), password strength guidance meter & caps-lock warning (`form-input.tsx`), decomposed white-label Branding Studio (`tenants/components/branding/` + `ResourceFormLayout` + `FormWrapper`), and `FormWrapper` conversion for `ChangeSlugDialog` and `OffboardMemberDialog`.
  - **Phase 4–5**: Organization paginated search & KPIs (`org-management-view.tsx`, `org-record-form.tsx`), RBAC module permission search & baseline diff (`module-permission-card.tsx`), PBAC policy template quick-starts (`policy-template-cards.tsx`), `MemberRoleForm` & `TemporalGrantBadge`, files grid/list layout, analytics daily timeseries chart (`analytics-activity-chart.tsx`), audit filter bar, `JsonDiffInspector`, `AuditRetentionCard` `FormWrapper` conversion, Razorpay checkout feedback (`change-plan-dialog.tsx`), and DSAR export/cooling-period UX.
  - **Phase 6–7**: Platform notification inbox (`/platform/notifications`, `NotificationInbox` with `scope="platform"`), WhatsApp template form page (`/whatsapp/templates/*`), support approval timeline, `PlatformDashboard` wired to `GET /api/v1/platform/metrics/summary`, tabbed `TenantInspector`, and responsive `/pricing` feature matrix.

**Note on verification**: Automated backend (`typecheck`, `lint`, `db:check`, `build`, `NODE_ENV=test npm test`) and frontend (`typecheck`, `lint`, `lint:design-tokens`, `lint:hrefs`, `test`, `build`) suites are run locally; the live paired Playwright + axe browser suite (`e2e/visual-baseline.e2e.ts`) runs in `.github/workflows/ui-accessibility.yml` when paired Postgres/Redis/API/Web servers are started together.

## 1. Executive Summary & Current Stage Assessment

Both repositories have completed deep functional, security, and architectural foundations (Waves 1–7 in `docs/plans/implementation-progress.md`), including:

- **Backend (`nodejs-backend`)**: 28 domain modules (`access`, `addresses`, `analytics`, `announcements`, `audit`, `billing`, `blog`, `chat`, `developers`, `email-templates`, `feature-flags`, `files`, `geo`, `health`, `identity`, `internal`, `leads`, `maintenance`, `notifications`, `onboarding`, `optional-modules`, `organization`, `platform`, `privacy`, `search`, `support`, `tenants`, `whatsapp`), strict PostgreSQL RLS, PBAC `GET /me/capabilities`, Socket.IO Redis emitter, and OpenAPI docs.
- **Frontend (`nextjs-frontend`)**: Next.js 16 (App Router + Turbopack), React 19, Tailwind CSS v4 (OKLCH), Radix UI + shadcn/ui, TanStack Query v5, Zustand v5, React Hook Form + Zod v4, and 28+ feature slices across four user surfaces:
  1. **Public & Marketing** (`/(marketing)/*`, `/pricing`, `/blog/*`)
  2. **Authentication & Onboarding** (`/(auth)/*`, `/w/[tenantSlug]/(auth)/*`, `/platform/login`, `/platform/enroll-2fa`, `/platform/reset-password`)
  3. **Customer Tenant Workspace** (`/(app)/w/[tenantSlug]/*`)
  4. **Platform Staff Control Plane** (`/platform/(portal)/*`)

### Key UI/UX Gaps Identified in the Current Codebase

A direct audit of both repositories shows that while security and business logic are mature, **visual polish, component reusability, theme consistency, and UX ergonomics vary significantly across modules**:

1. **Design System Drift (`brix-design-foundation.md` vs. actual `components/ui/*`)**:
   - `.agents/rules/brix-design-foundation.md` specifies `h-10 rounded-xl` default inputs/buttons, `rounded-2xl` cards/dialogs, `shadow-xs` with upper specular highlights, `active:scale-[0.98]`, and zero arbitrary bracket pixels.
   - However, `src/components/ui/button.tsx`, `input.tsx`, `card.tsx`, `dialog.tsx`, and `badge.tsx` still use legacy shadcn defaults (`h-9 rounded-md`, `rounded-[var(--radius)]`, `focus-visible:ring-[3px]`, `max-w-[calc(100%-2rem)]`).
2. **Coloring & Theme Fragmentation**:
   - `src/app/globals.css` defaults to flat neutral grayscale (`--primary: oklch(0.205 0 0)`) and lacks `--info`, `--surface-elevated`, `--chart-1..5` data-viz tokens, and semantic badge border/tint variables.
   - `src/app/layout.tsx` loads `Poppins` via `next/font/google`, whereas `src/features/tenants/theme.ts` defaults to `"Inter"` and injects external Google Fonts `<link>` tags at runtime (causing font flash and potential CSP friction).
   - `src/app/(auth)/layout.tsx` renders `text-white` unconditionally over `style={{ backgroundColor: "var(--primary, #09090b)" }}`, which breaks WCAG AA contrast whenever a tenant configures a light/pastel primary brand color.
   - Hardcoded Tailwind color shades (`text-emerald-500`, `text-amber-500`, `border-indigo-500/30 bg-indigo-600/15`) and arbitrary font/width brackets (`text-[10px]`, `text-[11px]`, `max-w-[120px]`, `w-[210px]`) appear across `PlatformShell`, `PlatformDashboard`, `LeadsTable`, `AnalyticsKpiCards`, `NotificationBell`, and `HierarchyTreeView`.
3. **Dual Shell Duplication (`AppShell` vs. `PlatformShell`)**:
   - `AppShell` (`src/components/organisms/app-shell.tsx`) has `AppSidebar`, `GlobalSearch` (`Cmd+K`), `Breadcrumbs`, `LanguageSwitcher`, `ThemeToggle`, `OfflineBanner`, and `max-w-6xl` content width (even though `DashboardPage` uses `max-w-7xl` inside it).
   - `PlatformShell` (`src/features/platform/components/platform-shell.tsx`) reimplements a separate sidebar/mobile drawer from scratch using non-persisted `useState(false)` collapse state, `md:w-18`/`md:w-68`, and omits `GlobalSearch`, `Breadcrumbs`, and `LanguageSwitcher`.
4. **Uneven Module UX & Missing Reusable Organisms**:
   - `FilesTable` and `InvoicesTable` have pagination, filter bars, and skeleton states; meanwhile `LeadsTable` uses native `window.confirm()`, plain `"Loading CRM leads..."` text, no pagination, no status filter tabs, and no empty-state action button.
   - `WhatsAppSettingsView` squeezes 9 distinct sections into a single horizontal scrollable `TabsList`, and renders a bare `<p role="status">` when restricted.
   - `BlogManager` displays dense multi-action cards without a structured table/grid switcher or standardized status badges.
   - `OrgManagementView` uses manual `useState` + raw `<form onSubmit>` instead of `FormWrapper` + controlled components.
5. **Backend UX Bottlenecks (`nodejs-backend`)**:
   - `PlatformDashboard` executes 5 separate list queries (`tenants?limit=100`, `staff?limit=100`, `plans`, `support-sessions`, `audit-logs`) and calculates counts client-side instead of calling a single aggregated summary endpoint.
   - `analytics` returns point-in-time KPIs (`GET /analytics/overview`) without time-series chart points for trend visualization.
   - `search` (`GET /search`) indexes static pages, members, files, roles, groups, and email templates, but omits Leads, Invoices, Departments/Shifts, Support Tickets, and has no Platform-surface global search endpoint.

---

## 2. Target Design System: Color Theme, Surface Elevation & Reusable Standards

Before module-by-module upgrades begin, both repositories must align on one **Single Source of Truth** design contract.

### 2.1 Color & Surface Token Architecture (`globals.css` + `theme.ts`)

All UI colors MUST resolve through semantic CSS custom properties in OKLCH space—zero raw hex values or one-off Tailwind palette classes in feature components.

#### A. Five-Layer Surface Elevation Ladder

| Layer             | Role                     | Light Mode Token                      | Dark Mode Token                           | Standard Classes                                           |
| :---------------- | :----------------------- | :------------------------------------ | :---------------------------------------- | :--------------------------------------------------------- |
| **L0 (Canvas)**   | App backdrop             | `--background: oklch(0.99 0.002 260)` | `--background: oklch(0.135 0.006 260)`    | `bg-background`                                            |
| **L1 (Shell)**    | Sidebar, sticky header   | `--sidebar: oklch(0.975 0.004 260)`   | `--sidebar: oklch(0.165 0.008 260)`       | `bg-sidebar border-sidebar-border`                         |
| **L2 (Surface)**  | Cards, tables, widgets   | `--card: oklch(1 0 0)`                | `--card: oklch(0.195 0.008 260)`          | `bg-card border border-border/80 shadow-xs rounded-2xl`    |
| **L3 (Floating)** | Popovers, menus, selects | `--popover: oklch(1 0 0)`             | `--popover: oklch(0.225 0.01 260)`        | `bg-popover border border-border shadow-md rounded-xl`     |
| **L4 (Overlay)**  | Dialogs, sheets, Cmd+K   | `--surface-overlay: oklch(1 0 0)`     | `--surface-overlay: oklch(0.21 0.01 260)` | `bg-background border border-border shadow-xl rounded-2xl` |

#### B. Brand & Dual-Surface Accent Separation

To prevent operator errors when staff switch between the **Platform Control Plane** and a **Customer Tenant Workspace** (especially during Support Sessions):

- **Default Platform Brand (`--primary`)**: Refined Enterprise Indigo (`oklch(0.51 0.21 264)` light / `oklch(0.65 0.19 264)` dark) with contrasting `--primary-foreground` (`oklch(0.985 0 0)`).
- **Platform Operator Console Scoped Theme (`.platform-surface`)**: Distinct Deep Slate-Violet/Indigo accent + subtle top status indicator stripe so operators always recognize the control-plane context immediately.
- **Tenant White-Label Overrides (`TenantThemeProvider` + `theme.ts`)**:
  - Continue injecting `--primary`, `--secondary`, `--accent`, `--ring`, `--radius`, and `--sidebar-*`, **plus** newly computed `--primary-foreground`, `--accent-foreground`, and `--chart-1..5` derived via WCAG 2.1 luminance ratio (`>= 4.5:1`).
  - Fix `AuthLayout` split-screen hero to use `bg-primary text-primary-foreground` + contrast-aware scrim (`from-black/60` when primary is dark, or neutral card surface when contrast ratio `< 4.5`).

#### C. Semantic Status & Data-Viz Tokens (WCAG 2.1 AA)

| Semantic State                               | CSS Tokens                                   | Badge / Banner Pattern (Icon + Label Required)                                    |
| :------------------------------------------- | :------------------------------------------- | :-------------------------------------------------------------------------------- |
| **Success / Active / Published / Won**       | `--success` / `--success-foreground`         | `bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25`  |
| **Warning / Pending / In Review / Expiring** | `--warning` / `--warning-foreground`         | `bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25`          |
| **Destructive / Suspended / Failed / Lost**  | `--destructive` / `--destructive-foreground` | `bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25`              |
| **Info / Draft / Trial / Processing**        | `--info` / `--info-foreground`               | `bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25`              |
| **Neutral / Archived / Skipped**             | `--muted` / `--muted-foreground`             | `bg-muted/80 text-muted-foreground border-border/70`                              |
| **Charts (`--chart-1` to `--chart-5`)**      | 5 perceptually uniform OKLCH hues            | Derived from tenant/platform primary + complementary emerald, amber, cyan, violet |

---

### 2.2 Reusable Component Inventory (Target Atomic Catalog)

All feature modules MUST compose from these standardized building blocks instead of rolling bespoke markup:

| Layer        | Component                              | Standardization Target                                                                                                                                                                                                                         |
| :----------- | :------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **UI Atom**  | `Button`                               | `sm: h-8 rounded-lg`, `default: h-10 rounded-xl`, `lg: h-12 rounded-xl`, `icon: size-10 rounded-xl`, `icon-sm: size-8 rounded-lg`; upper specular highlight + `active:scale-[0.98]`; built-in `loading` prop with spinner & `aria-busy`.       |
| **UI Atom**  | `Input` / `Textarea` / `SelectTrigger` | Default `h-10 rounded-xl` (compact table filter variant `h-8 rounded-lg`); unified focus ring `focus-visible:ring-3 focus-visible:ring-ring/40`.                                                                                               |
| **UI Atom**  | `Card` / `Dialog` / `Sheet`            | Default `rounded-2xl border-border/80 shadow-xs` (Card) and `rounded-2xl shadow-xl` (Dialog); eliminate `rounded-[var(--radius)]` & arbitrary brackets.                                                                                        |
| **UI Atom**  | `Badge` + **`StatusBadge`** (Molecule) | Add `info` and `neutral` variants; create `<StatusBadge status={...} showDot / icon />` so no table ever hand-codes status colors or relies on color alone.                                                                                    |
| **Molecule** | `PageHeader`                           | Add `eyebrow`, `badge`, `backHref`, `breadcrumbs` compatibility, `text-balance font-bold`, and responsive action wrapping (`flex-col sm:flex-row`).                                                                                            |
| **Molecule** | `FilterBar`                            | Unified search input (debounced + clear button) + status segmented pills + optional select dropdowns + active filter count + "Reset filters" action.                                                                                           |
| **Molecule** | `KpiStatCard`                          | Standardized metric card with uppercase micro-label, `tabular-nums` primary figure, trend delta pill (`+12.4%`), optional sparkline, and footer action link.                                                                                   |
| **Molecule** | `AccessRestrictedState` & `ErrorState` | Standard accessible 403 card and retryable API error banner (eliminates raw `<p role="status">` / inline ad-hoc lock boxes).                                                                                                                   |
| **Molecule** | `CopyableValue` & `UserAvatarChip`     | Reusable masked/copyable IDs, slugs, API keys, and consistent member avatar + name + email cell.                                                                                                                                               |
| **Organism** | `AppShell` (Unified)                   | Shared responsive layout for **both** Tenant Portal and Platform Console via props/slots (`surface="tenant" \| "platform"`, `containerWidth: "default" \| "wide"`, persistent sidebar collapse, `Cmd+K` search, notifications, theme, locale). |
| **Organism** | `DataTable`                            | Generic, typed table wrapper built over `Table` + `TablePagination` + `ColumnConfigDropdown` + `EmptyState` + `AccessRestrictedState` + `Skeleton` rows + sort headers + optional bulk selection bar + mobile responsive card fallback.        |
| **Organism** | `ResourceFormLayout`                   | Standardized create/edit page wrapper (`*-form-page.tsx`) with sticky footer Save/Cancel bar, unsaved-changes prompt, and 12-col (`8/4`) main + metadata layout.                                                                               |
| **Organism** | `ChartCard`                            | Standardized responsive chart container (time-series area/bar/donut via lightweight SVG or `recharts`) with timeframe selector (`7d`/`30d`/`90d`), loading skeleton, and empty state.                                                          |

---

## 3. Phase-Wise Implementation Roadmap

### Phase 0: Baseline Audit, Visual Guardrails & Quality Gates

**Goal**: Lock in automated verification before touching visual components so regressions are caught immediately.

- **Frontend (`nextjs-frontend`)**:
  - Audit and catalog all arbitrary bracket classes (`w-[...]`, `text-[10px]`, `max-w-[...]`) and hardcoded hex/color classes across `src/` via a lint/check script (`scripts/check-design-tokens.mjs`).
  - Add Playwright visual-regression baseline screenshots (`e2e/visual-baseline.e2e.ts`) at Desktop (`1440×900`) and Mobile (`390×844`) for Marketing, Login, Tenant Dashboard, Platform Dashboard, Settings, and Data Tables in both Light and Dark modes.
  - Add `@axe-core/playwright` automated WCAG 2.1 AA contrast & landmark assertions into E2E checks.
- **Backend (`nodejs-backend`)**:
  - Verify OpenAPI specs (`src/docs/routes/*`) match all UI-facing DTOs that will be extended in Phases 2–7.

---

### Phase 1: Design Tokens, Color Theme Engine & Atomic Primitives

**Goal**: Bring `globals.css`, typography, tenant theming, and all `src/components/ui/*` atoms into 100% alignment with BrixUI & WCAG 2.1 AA.

- **Frontend (`nextjs-frontend`)**:
  - **Tokens (`src/app/globals.css`)**:
    - Introduce OKLCH surface ladder (`--background`, `--card`, `--popover`, `--sidebar`), refined `--primary` indigo anchor, semantic `--info`, `--success`, `--warning`, `--destructive` foreground/border pairs, and `--chart-1..5`.
    - Add utility classes for `.tabular-nums`, `.specular-highlight`, subtle dot-matrix canvas, and reduced-motion respect (`@media (prefers-reduced-motion: reduce)`).
  - **Font Loading (`src/app/layout.tsx` & `src/features/tenants/theme.ts`)**:
    - Preload supported tenant font families (`Inter`, `Plus Jakarta Sans`, `Geist`, `Poppins`, `Outfit`, `Roboto`) via `next/font/google` CSS variables instead of runtime external `<link>` injection—eliminating FOUT and tightening CSP `style-src` / `font-src`.
  - **Contrast-Safe Tenant Theming (`src/features/tenants/theme.ts` & `tenant-theme-provider.tsx`)**:
    - Auto-compute WCAG-compliant `--primary-foreground`, `--accent-foreground`, and `--ring` from tenant hex inputs using `getLuminance()` / `getContrastRatio()`.
    - Ensure dark mode overrides (`primaryDarkColor`, `accentDarkColor`) automatically fall back to luminance-adjusted light variants if the tenant only configured a light primary color.
  - **Atomic Primitives (`src/components/ui/*`)**:
    - Upgrade `button.tsx` (BrixUI height scale `h-8`/`h-10`/`h-12`, `rounded-xl`, specular highlight, `active:scale-[0.98]`, `loading` prop).
    - Upgrade `input.tsx`, `textarea.tsx`, `select.tsx`, `card.tsx`, `dialog.tsx`, `sheet.tsx`, `tabs.tsx`, `badge.tsx`, `skeleton.tsx`, `tooltip.tsx`, `table.tsx` to uniform radius/border/focus tokens and remove arbitrary brackets (`focus-visible:ring-3`).
- **Backend (`nodejs-backend`)**:
  - Validate `TenantBranding` hex/font/radius schemas (`src/modules/tenants/tenants.dto.ts`) support optional dark-mode tokens cleanly and expose computed defaults cleanly in `GET /tenants/public/resolve` and `GET /tenants/:tenantId/branding`.

---

### Phase 2: Unified App Shell, Reusable Organisms & Global Command Palette

**Goal**: Eliminate shell divergence between Tenant and Platform consoles, ship the standardized `DataTable` / `FilterBar` / `KpiStatCard` / `StatusBadge` library, and upgrade `Cmd+K` search across both repos.

- **Backend (`nodejs-backend`)**:
  - **Expand Tenant Search (`src/modules/search/*`)**: Add search adapters for **Leads** (`leads:read`), **Invoices** (`billing:read`), **Departments & Shifts** (`departments:read`), **Support Tickets** (`support:read`), and **WhatsApp Contacts/Templates** (`whatsapp-*:read`). Return unified `badge` / `shortcut` metadata for rich `Cmd+K` grouping.
  - **Add Platform Global Search (`GET /api/v1/platform/search`)**: Permission-filtered search across Workspaces (`tenants`), Staff (`staff`), Users (`users`), Plans (`plans`), Blog Posts (`blog`), and Platform Navigation Pages/Actions.
- **Frontend (`nextjs-frontend`)**:
  - **Shell Unification (`src/components/organisms/app-shell.tsx` + `platform-shell.tsx`)**:
    - Parameterize `AppShell` (`surface: "tenant" | "platform"`, `containerWidth: "default" | "wide"`, `topBanner`, `sidebarHeaderSlot`, `sidebarNavSlot`, `headerRightSlot`).
    - Refactor `PlatformShell` to wrap `AppShell` rather than duplicating sidebar/drawer/layout code—giving Platform Operators persistent sidebar collapse (`useUiStore`), `Breadcrumbs`, `GlobalSearch` (`Cmd+K`), `LanguageSwitcher`, and accessible `Sheet` mobile navigation.
    - Standardize main content container to `max-w-7xl mx-auto w-full px-4 py-5 sm:px-6 lg:px-8`.
  - **Reusable Molecules & Organisms**:
    - Build `StatusBadge`, `FilterBar`, `KpiStatCard`, `AccessRestrictedState`, `ErrorState`, `CopyableValue`, `UserAvatarChip`, `DataTable`, `ResourceFormLayout`, and `ChartCard` under `src/components/molecules/` and `src/components/organisms/`.
  - **Upgrade `GlobalSearch` (`Cmd+K`)**:
    - Group results by category with keyboard navigation (`↑`/`↓`/`Enter`/`Esc`), recent searches (persisted in `sessionStorage`), quick-action badges, and dual-mode routing (`tenant` vs `platform`).

---

### Phase 3: Authentication, Onboarding, Workspace Selection & Branding Studio

**Goal**: Deliver a crisp, contrast-safe, conversion-grade entry experience and white-label customization studio.

- **Modules Covered**: `identity/auth`, `identity/sso`, `identity/users`, `onboarding`, `tenants` (switcher, branding, settings, url, smtp).
- **Backend (`nodejs-backend`)**:
  - Ensure `GET /tenants/public/resolve` returns full branding contrast/layout hints (`authLayout`, `authHeadline`, `authSubtitle`, `sidebarTheme`, `primaryDarkColor`) in one fast cached call so SSR renders without client flash.
  - Expose step deep-link metadata (`actionPath`, `estimatedMinutes`) in `GET /tenants/:tenantId/onboarding`.
- **Frontend (`nextjs-frontend`)**:
  - **Auth & Tenant Auth (`src/app/(auth)/layout.tsx`, `login-form.tsx`, `register-form.tsx`, `two-factor-challenge-form.tsx`, `magic-link`, `accept-invite-form.tsx`)**:
    - Fix split-screen contrast bug: replace hardcoded `text-white` over `var(--primary)` with contrast-aware surface tokens (`--primary-foreground` + adaptive scrim overlay).
    - Add password strength meter, inline caps-lock/validation feedback, SSO domain discovery transition animation, and cohesive OTP 6-digit segmented input for 2FA & Staff Enrollment (`/platform/enroll-2fa`, `/platform/login`, `/platform/reset-password`).
  - **Workspace Selector (`/select-workspace`) & `TenantSwitcher`**:
    - Upgrade `/select-workspace` from a plain list to searchable workspace cards showing tenant logo, role badge, plan tier, and quick "Launch Workspace" CTA.
    - Replace `text-[9px]` / `text-[11px]` in `TenantSwitcher` with standard `text-xs` tokens and instant optimistic switching indicator.
  - **Onboarding (`OnboardingChecklistCard`)**:
    - Convert into a sleek, collapsible progress banner with step completion animations, time estimates, and direct deep-links to target settings pages.
  - **White-Label Branding Studio (`TenantBrandingCard` + `ImageCropperDialog`)**:
    - Refactor the 1,950-line monolithic `tenant-branding-card.tsx` into modular sub-panels (Palette & Contrast Guard, Typography & Radius, Assets & Cropper, Live Interactive App/Auth/Email Preview).
    - Show real-time **WCAG AA Contrast Pass/Fail badge** right next to Primary/Accent color pickers before saving.
  - **Workspace Settings Navigation (`settings-nav.tsx`)**:
    - Group the 13 settings tabs into logical sections (**Personal**, **Workspace & Brand**, **Security & Access**, **Integrations & Billing**) via a clean left vertical sub-nav on desktop + compact select/pill bar on mobile (fixing horizontal tab overflow on tablets/phones).

---

### Phase 4: Team, Access Control (RBAC/PBAC), Organization & Geo Hierarchy

**Goal**: Make complex enterprise authorization and org structure intuitive, visual, and completely free of raw forms or ad-hoc tables.

- **Modules Covered**: `tenants/team`, `invitations`, `access/rbac`, `access/policies`, `access/user-groups`, `access/access-simulator`, `organization`/`org`, `hierarchy`, `assignments`, `addresses`, `geo`.
- **Backend (`nodejs-backend`)**:
  - Support pagination/search/filter parameters consistently across `roles`, `user-groups`, `policies`, and `departments`/`shifts` list endpoints.
  - Add `GET /tenants/:tenantId/org/summary` (counts for departments, shifts, unassigned members, and scoped policies) for quick org header KPIs.
- **Frontend (`nextjs-frontend`)**:
  - **Team Directory (`TeamMembersList`, `MemberDrawer`, `InviteMemberDialog`, `BulkImportMembersDialog`, `OffboardMemberDialog`)**:
    - Migrate `TeamMembersList` onto standard `DataTable` with `StatusBadge`, `UserAvatarChip`, role pills, and seat capacity header meter.
    - Polish `MemberDrawer` into a clean tabbed slide-over (`Profile`, `Roles & Expiry`, `Data Scopes`, `Security/Addresses`) with clear temporal grant countdown chips (`validFrom`/`validTo`).
    - Enhance `BulkImportMembersDialog` with step indicator (Upload CSV → Column Preview & Validation Diff → Import Progress).
  - **RBAC Roles & Permission Matrix (`ModulePermissionCard`, `RoleStatsCards`, `RolesMatrix`)**:
    - Standardize matrix checkboxes with "Select All in Module", permission search filter, and visual diff indicator between system default vs. custom role overrides.
  - **PBAC Policies & Simulator (`PoliciesTable`, `PolicyFormPage`, `AccessSimulatorCard`, `EffectiveAccessView`)**:
    - Migrate `PoliciesTable` to `DataTable` with `POST /policies/from-template` quick-start template cards (`OWN`, `TEAM`, `DEPARTMENT`, `GEO`, etc.).
    - Upgrade `AccessSimulatorCard` with clear **ALLOW / DENY reason trace**, matched policy badges, and side-by-side "Why granted / Why denied" breakdown.
  - **Organization, Shifts & Reporting Hierarchy (`OrgManagementView`, `MemberScopesPanel`, `HierarchyTreeView`, `EntityAssignmentsControl`)**:
    - Refactor `OrgManagementView` raw `<form>` + `useState` into `FormWrapper` + `ControlledInput`/`ControlledSelect` (or dedicated slide-over/page forms per the 4–5 field invariant).
    - Replace `HierarchyTreeView` arbitrary `w-[210px]` selects with standard `w-52`, add collapsible tree branches, search/highlight member in tree, manager badge, and direct-report count pill.
  - **Addresses & Geo (`AddressBook`, `WorkspaceAddressBook`, `GeoAddressFields`)**:
    - Standardize address cards with primary/verified `StatusBadge`, clean Country → State → District → Locality cascade loading states, and `ConfirmDialog` for deletion.

---

### Phase 5: Revenue, CRM, Files, Analytics, Audit & Privacy Modules

**Goal**: Bring high-frequency operational and compliance workflows up to top-tier SaaS parity with charts, rich previews, and zero native browser dialogs.

- **Modules Covered**: `leads`, `billing`, `plans`, `files`, `analytics`, `audit`, `privacy`.
- **Backend (`nodejs-backend`)**:
  - **Leads (`src/modules/leads/*`)**: Add `GET /tenants/:tenantId/leads/summary` (counts and `valueMinor` totals grouped by `LeadStatus` for pipeline KPIs & Kanban columns) and ensure `sortBy`/`sortOrder`/`status` query params are supported cleanly.
  - **Analytics (`src/modules/analytics/*`)**: Add `GET /tenants/:tenantId/analytics/timeseries?range=7d|30d|90d` returning daily buckets (`activeMembers`, `filesUploaded`, `apiRequests`, `emailsSent`, `whatsappMessages`) to power real charts.
  - **Audit (`src/modules/audit/*`)**: Include structured `before` / `after` metadata diff summary flags in audit log responses where applicable.
- **Frontend (`nextjs-frontend`)**:
  - **CRM Leads (`LeadsTable`, `LeadFormPage`)**:
    - **Critical Fix**: Replace native `confirm(...)` with `ConfirmDialog`.
    - Upgrade `LeadsTable` to `DataTable` with status filter tabs (`All`, `New`, `Contacted`, `Qualified`, `Proposal`, `Won`, `Lost`), `KpiStatCard` pipeline summary row, `StatusBadge` (with confidential lock indicator), `TablePagination`, and optional **Pipeline Kanban View** toggle.
    - Polish `LeadFormPage` with `ResourceFormLayout` (8/4 grid: lead details + assignment/department/geo sidebar).
  - **Billing & Plans (`InvoicesTable`, `PaymentsTable`, `TenantBillingCard`, `PlanCard`, `PricingPage`)**:
    - Upgrade `InvoicesTable` & `PaymentsTable` to unified `DataTable` + `StatusBadge` + slide-over itemized invoice receipt preview with print/PDF styling.
    - Polish `TenantBillingCard` & `/pricing` comparison grid with clear monthly/annual toggle, "Current Plan" highlight ring, and Razorpay checkout loading/confirmation feedback.
  - **Files & Storage (`FilesTable`, `FileUploader`, `FilePreviewDialog`, `FilesSummary`, `RecentFilesCard`)**:
    - Add interactive drag-and-drop dropzone with multi-file progress queue drawer (`UploadList`), grid/list view toggle, folder breadcrumb bar (`Home > Folder > Subfolder`), and inline ClamAV scan `StatusBadge` (`SCANNING`, `CLEAN`, `INFECTED`).
  - **Analytics & Reports (`AnalyticsKpiCards`, `ActivityFeedTimeline`, `ReportsManager`)**:
    - Add standardized `ChartCard` visualizations (Time-Series Area Chart for activity/usage, Donut/Bar breakdown for role distribution & storage by type) backed by the new `/analytics/timeseries` endpoint.
    - Remove `max-w-[120px]` / `text-[11px]` arbitrary classes; use `tabular-nums` on all numeric metrics.
  - **Audit Logs (`AuditLogsTable`, `AuditRetentionCard`)**:
    - Standardize on `DataTable` + `FilterBar` (date range, actor, action, result) + Cryptographic Chain Integrity banner (`Verified` / `Tampered` / `Pending`) + JSON diff inspector drawer for log metadata.
  - **Privacy & Compliance (`DataPrivacyCard`, `WorkspaceDataCard`, `CookieBanner`)**:
    - Upgrade DSAR export status table to `DataTable` + `StatusBadge`, add clear cooling-period countdown banner for scheduled deletions, and ensure `CookieBanner` uses L3 floating surface styling without obstructing mobile CTAs.

---

### Phase 6: Real-Time Collaboration & Omnichannel Communications

**Goal**: Transform dense multi-tab communication screens into cohesive, distraction-free workspaces with real-time polish.

- **Modules Covered**: `chat`, `whatsapp`, `email-templates`, `notifications`, `announcements`, `support`, `developers`, `realtime`.
- **Backend (`nodejs-backend`)**:
  - **Notifications (`src/modules/notifications/*`)**: Ensure `GET /notifications` supports `status=unread|all|archived` and `type` filters for a dedicated full-page Notification Center (not just the dropdown bell).
  - **WhatsApp (`src/modules/whatsapp/*`)**: Expose lightweight unread inbox counter in `GET /tenants/:tenantId/whatsapp/overview` for nav badge visibility.
  - **Developers (`src/modules/developers/*`)**: Support delivery log retry (`POST /webhooks/:id/deliveries/:deliveryId/retry`) feedback and filterable status codes.
- **Frontend (`nextjs-frontend`)**:
  - **Team & Platform Chat (`ChatWorkspace`, `ChatSidebar`, `ChatMessageItem`, `ChatComposer`)**:
    - Refine 2-column split view with crisp mobile slide transitions, "New messages" unread divider, date separators, grouped consecutive messages from the same sender, attachment image lightbox, typing indicator pill, and Socket.IO `ConnectionStatus` micro-dot.
  - **WhatsApp Business (`WhatsAppSettingsView` + 9 tabs)**:
    - **Major UX Refactor**: Replace the cramped 9-item horizontal scrollable `TabsList` with a structured **2-level or left vertical sub-navigation** grouping:
      - _Operations_: Overview, Inbox (2-pane split chat), Campaigns, Contacts
      - _Assets & Setup_: Templates (live phone preview), Compose & Logs, Phone Numbers, Account & Token Expiry, Usage & Billing
    - Replace bare `<p role="status">` fallback with `<AccessRestrictedState />`.
    - Polish `WhatsAppTemplateBuilderDialog` with BrixUI device frame (`rounded-4xl` simulated mobile screen).
  - **Email Templates (`TemplateStudio`, `TemplatesTable`, `DevicePreview`, `VersionHistoryDrawer`)**:
    - Standardize `TemplatesTable` onto `DataTable` + `StatusBadge`.
    - Polish `TemplateStudio` header toolbar (Desktop/Mobile device toggle, Code/Visual switch, Merge Variable drawer, Test Send modal, Save state indicator) and upgrade `VersionHistoryDrawer` with side-by-side diff preview.
  - **Notifications & Announcements (`NotificationBell`, `NotificationPreferencesCard`, `PushSettingsCard`, `AnnouncementBanner`, `ChangelogDrawer`)**:
    - Add a dedicated `/w/[tenantSlug]/notifications` (and `/platform/notifications`) full inbox view with filter tabs (`All`, `Unread`, `Archived`), bulk "Mark all read", and direct deep-link to preferences.
    - Replace `text-[10px]` unread dot in `NotificationBell` with clean semantic `bg-destructive text-destructive-foreground` badge.
    - Polish `AnnouncementBanner` severity tones (`info`, `warning`, `success`) and `ChangelogDrawer` timeline formatting.
  - **Support & Feedback (`SupportTicketsCard`, `FeedbackWidget`, `SupportApprovalsPanel`)**:
    - Refactor `SupportTicketsCard` raw `useState` forms to `FormWrapper`, use `DataTable` + `StatusBadge` for ticket list, and upgrade the ticket conversation `Sheet` to match `ChatMessageItem` ergonomics.
  - **Developers & Webhooks (`ApiKeysCard`, `WebhooksCard`)**:
    - Standardize tables with `DataTable`, add one-time secret reveal box with `CopyableValue` + warning callout, and add expandable webhook delivery payload/response status inspector.

---

### Phase 7: Platform Control Plane, Marketing & Editorial Blog

**Goal**: Elevate the Platform Operator Console and Public/Blog experience to the same cohesive standard.

- **Modules Covered**: `platform/*`, `marketing`, `blog`, `blog-admin`, `feature-flags`, `maintenance`, `optional-modules`.
- **Backend (`nodejs-backend`)**:
  - **Platform Dashboard Summary (`GET /api/v1/platform/metrics/summary`)**: Single aggregated endpoint returning tenant counts by status, active staff count, active plans, active support sessions, recent database health/migrations, and last 6 audit events—replacing the 5-call client-side waterfall in `PlatformDashboard`.
  - **Platform Analytics / Blog Metrics**: Optional read-only post view/publication cadence counts for `BlogManager` header KPIs.
- **Frontend (`nextjs-frontend`)**:
  - **Platform Control Plane (`PlatformDashboard`, `TenantsTable`, `TenantInspector`, `StaffTable`, `UsersTable`, `SupportSessionsTable`, `DatabaseOperationsTable`, `PlatformMetricsDashboard`, `PlatformPoliciesTable`, `PlatformGroupsManager`)**:
    - Adopt unified `AppShell` (`surface="platform"`) with `PlatformSearch` (`Cmd+K`) and breadcrumbs.
    - Refactor `PlatformDashboard` to consume `GET /platform/metrics/summary` with `KpiStatCard` + `ChartCard` + quick-action bar.
    - Standardize `TenantsTable`, `StaffTable`, `UsersTable`, `SupportSessionsTable`, `DatabaseOperationsTable`, and `PlatformPoliciesTable` onto `DataTable` + `StatusBadge`.
    - Polish `TenantInspector` with clean tabbed sections (`Overview`, `Subscription & Quotas`, `Modules & Flags`, `Database & RLS`, `Audit & Support`).
  - **Public Marketing (`HeroSection`, `PlatformSections`, `MarketingHeader`, `MarketingFooter`, `/pricing`)**:
    - Upgrade `HeroSection` & `PlatformOverview` with consistent BrixUI `rounded-3xl`/`rounded-4xl` showcase frames, crisp dark-mode border contrast, responsive mobile menu drawer, and interactive pricing tier comparison table.
  - **Public Blog & Blog Admin (`BlogCards`, `BlogArticle`, `BlogSearch`, `BlogManager`, `BlogFormPage`, `TaxonomyManager`, `MediaManager`)**:
    - Replace plain `"Loading posts..."` / unstyled `BlogManager` buttons with `PageHeader`, `FilterBar`, `DataTable` / card-grid toggle, `StatusBadge` (`DRAFT`, `IN_REVIEW`, `SCHEDULED`, `PUBLISHED`, `ARCHIVED`), and `Skeleton` states.
    - Add reading-time pill, sticky table of contents (`BlogArticle`), copy-link share feedback, and responsive image aspect ratios across public `/blog` routes.

---

## 4. Complete Module-by-Module Improvement Matrix

| Module (Backend ↔ Frontend)                                                                                           | Current UI/UX Gaps                                                                              | Planned Backend (`nodejs-backend`)                                  | Planned Frontend (`nextjs-frontend`)                                                  | Phase |
| :-------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------- | :------------------------------------------------------------------ | :------------------------------------------------------------------------------------ | :---- |
| **Design System / Theme** (`tenants` ↔ `globals.css`, `components/ui/*`, `theme.ts`)                                  | Monochrome primary, legacy `h-9 rounded-md`, runtime Google Font links, arbitrary brackets      | Validate dark-mode branding tokens in `public/resolve` & `branding` | OKLCH tokens, WCAG foreground auto-calc, `next/font` preloading, BrixUI atoms         | P1    |
| **Shell & Navigation** (`health`/`search` ↔ `AppShell`, `PlatformShell`, `SidebarNav`, `GlobalSearch`)                | Two separate shells (`AppShell` vs `PlatformShell`), `max-w-6xl` vs `max-w-7xl`, partial search | Expand `GET /search` entities; add `GET /platform/search`           | Unified `AppShell` (`tenant` & `platform`), `Cmd+K` grouping & recents                | P2    |
| **Auth & SSO** (`identity` ↔ `identity/auth`, `identity/sso`, `AuthLayout`)                                           | `text-white` over dynamic `--primary` contrast failure; plain OTP inputs                        | Ensure public tenant resolve includes contrast-safe metadata        | Adaptive contrast hero, 6-slot OTP input, SSO transition states, strength meter       | P3    |
| **Users & Profile** (`identity/users` ↔ `identity/users`, `settings/profile`)                                         | Separate card styles; modal vs page inconsistency                                               | —                                                                   | Unified settings card rhythm, session device icons, inline email-change UX            | P3    |
| **Onboarding** (`onboarding` ↔ `onboarding`)                                                                          | Static checklist; lacks step time/context hints                                                 | Optional step metadata (`estimatedMinutes`, `actionPath`)           | Collapsible progress hero, completion micro-celebration, deep links                   | P3    |
| **Tenants & Branding** (`tenants` ↔ `tenants`, `settings/*`)                                                          | 1,950-line branding file; 13 horizontal settings tabs overflow on mobile                        | Canonical settings/branding validation                              | Modular Branding Studio + live WCAG check; grouped vertical Settings Nav              | P3    |
| **Team & Invitations** (`access/members`, `identity/invitations` ↔ `tenants/team`)                                    | Custom table markup; inconsistent badge variants                                                | —                                                                   | `DataTable`, `UserAvatarChip`, `StatusBadge`, tabbed `MemberDrawer`, import stepper   | P4    |
| **RBAC, PBAC & Groups** (`access/rbac`, `pbac`, `groups` ↔ `access/*`)                                                | Dense permission grids; complex policy debugging                                                | Consistent pagination/search params                                 | Matrix select-all/filter, policy template cards, visual Allow/Deny simulator          | P4    |
| **Org, Hierarchy & Assignments** (`organization` ↔ `org`, `hierarchy`, `assignments`)                                 | Raw `<form>` + `useState` in `OrgManagementView`; `w-[210px]` in tree                           | `GET /org/summary` counts                                           | `FormWrapper` conversion, interactive collapsible org tree, clean scope pills         | P4    |
| **Addresses & Geo** (`addresses`, `geo` ↔ `addresses`, `geo`)                                                         | Basic cards & native spacing                                                                    | —                                                                   | Standardized address cards, verified badge, smooth geo cascade skeletons              | P4    |
| **CRM Leads** (`leads` ↔ `leads`)                                                                                     | Native `confirm()`, plain loading text, no pagination/filters                                   | `GET /leads/summary` by stage; verify sort/filter params            | `DataTable`, `ConfirmDialog`, `StatusBadge`, pipeline KPIs + Kanban toggle            | P5    |
| **Billing & Plans** (`billing` ↔ `billing`, `plans`, `/pricing`)                                                      | Mixed button/card spacing; basic invoice modal                                                  | —                                                                   | `DataTable`, itemized invoice drawer + print view, interactive plan comparison        | P5    |
| **Files & Storage** (`files` ↔ `files`)                                                                               | Good table baseline, lacks grid view & folder breadcrumb polish                                 | —                                                                   | Drag-drop zone, Grid/List toggle, breadcrumb path bar, ClamAV `StatusBadge`           | P5    |
| **Analytics & Reports** (`analytics` ↔ `analytics`)                                                                   | KPI numbers only (no charts); arbitrary `max-w-[120px]`/`text-[11px]`                           | `GET /analytics/timeseries` daily series                            | `ChartCard` (area/bar/donut), `KpiStatCard` with `tabular-nums`, report run drawer    | P5    |
| **Audit Logs** (`audit` ↔ `audit`)                                                                                    | Custom table/filters; plain JSON modal                                                          | Optional structured diff summary flags                              | `DataTable` + `FilterBar`, cryptographic chain status banner, JSON diff view          | P5    |
| **Privacy & GDPR** (`privacy` ↔ `privacy`)                                                                            | Basic export table & password modal                                                             | —                                                                   | `DataTable` DSAR history, cooling-period countdown banner, polished `CookieBanner`    | P5    |
| **Chat & Realtime** (`chat` ↔ `chat`, `realtime`)                                                                     | Dense message list; no attachment lightbox                                                      | —                                                                   | Unread divider, grouped messages, lightbox preview, socket status indicator           | P6    |
| **WhatsApp Business** (`whatsapp` ↔ `whatsapp`)                                                                       | 9 cramped horizontal tabs; bare `<p>` restricted fallback                                       | Inbox unread count in overview response                             | 2-group vertical sub-nav, split-pane inbox, `<AccessRestrictedState />`, device frame | P6    |
| **Email Templates** (`email-templates` ↔ `email-templates`)                                                           | Heavy studio header; plain table/version drawer                                                 | —                                                                   | `DataTable`, refined `TemplateStudio` toolbar, visual version diff drawer             | P6    |
| **Notifications & Announcements** (`notifications`, `announcements` ↔ `notifications`, `announcements`)               | Dropdown-only notifications; `text-[10px]` counter                                              | Ensure `status`/`type` query filters on `GET /notifications`        | Dedicated `/notifications` inbox page, semantic counter badge, severity banners       | P6    |
| **Support & Approvals** (`support`, `platform/support-access` ↔ `support`, `support-approvals`)                       | Raw `useState` forms in `SupportTicketsCard`                                                    | —                                                                   | `FormWrapper` conversion, `DataTable`, thread-style ticket drawer, approval timeline  | P6    |
| **Developers (API Keys & Webhooks)** (`developers` ↔ `developers`)                                                    | Custom tables; basic log view                                                                   | Delivery retry response details                                     | `DataTable`, one-time secret `CopyableValue` box, payload/response inspector          | P6    |
| **Platform Console** (`platform`, `maintenance`, `feature-flags`, `optional-modules` ↔ `platform/*`, `feature-flags`) | 5-call dashboard waterfall; separate shell; custom tables                                       | `GET /platform/metrics/summary`                                     | Unified `AppShell`, single-query KPI/Chart dashboard, tabbed `TenantInspector`        | P7    |
| **Marketing & Blog** (`blog` ↔ `marketing`, `blog`, `blog-admin`)                                                     | Unstyled `BlogManager` action row; plain loading text                                           | Optional post stats summary                                         | `DataTable`/grid toggle, editorial `StatusBadge`, TOC & reading progress on `/blog`   | P7    |

---

## 5. Cross-Cutting Engineering & UX Standards (Non-Negotiable Rules)

Every phase PR MUST enforce:

1. **Zero Arbitrary Pixels & Zero Hardcoded Colors**: All spacing/sizing uses Tailwind v4 continuous scale (`h-10`, `w-52`, `rounded-xl`, `rounded-2xl`, `text-xs`) and OKLCH CSS variables.
2. **Zero Native Browser Dialogs**: Never use `window.confirm()`, `window.alert()`, or `window.prompt()`; always use `ConfirmDialog` or `Dialog`.
3. **Mandatory Form Architecture**: All forms use `FormWrapper` + `Controlled*` components (`h-10 rounded-xl` default), respecting the `<= 4 fields` Dialog vs. `> 4–5 fields` Dedicated Page invariant.
4. **Complete Async State Coverage**: Every data view explicitly implements **Loading** (`Skeleton` matching layout), **Empty** (`EmptyState` with primary CTA when permitted), **Error** (`ErrorState` with retry), **Restricted** (`AccessRestrictedState` on 403/missing permission), and **Success**.
5. **Permission & Capability Parity**: Every UI action remains fail-closed behind `hasPlatformPermission` / `hasTenantPermission` + `<Can>` / `useCan()`, mirrored identically by backend guards.
6. **Accessibility (WCAG 2.1 AA)**:
   - Contrast `>= 4.5:1` for normal text and `>= 3:1` for large text/UI icons across Light, Dark, and custom Tenant Themes.
   - Status is never communicated by color alone (pair with icon, dot, or label).
   - Keyboard navigation (`Tab`, `Enter`, `Escape`, Arrow keys in menus/Cmd+K/selects) and `prefers-reduced-motion` support.
7. **Downward Import Boundaries**: `components/ui` -> `components/molecules` -> `components/organisms` -> `features/*` -> `app/*`, enforced by `eslint.config.mjs` and barrel exports (`index.ts`).

---

## 6. Verification & Rollout Strategy per Phase

Each phase ships as an independent, backward-compatible increment (API additions in `nodejs-backend` deploy before or alongside dependent UI in `nextjs-frontend`):

1. **Backend Verification**:
   - `npm run typecheck`, `npm run lint`, `npm run db:check` (if any schema/index touched), `npm run build`, and `npm test` on isolated PostgreSQL/Redis.
2. **Frontend Verification**:
   - `npm run format:check`, `npm run typecheck`, `npm run lint`, `npm run lint:hrefs`, `npm run test`, and `npm run build`.
   - Design token check (`check-design-tokens.mjs`) confirming zero newly introduced arbitrary pixel classes or hardcoded hex values.
3. **Paired E2E & Accessibility Verification**:
   - Playwright browser flows (`npm run test:e2e`) covering Desktop (`1440×900`) and Mobile (`390×844`) viewports in both Light and Dark themes + `@axe-core/playwright` zero critical/serious violation gate.

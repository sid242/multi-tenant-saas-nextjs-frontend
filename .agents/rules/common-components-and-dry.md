# Common Components, Utilities & DRY Principle — Frontend Rule

This rule is **mandatory** for all code written or modified in `next-frontend-foundation`. Always prefer reusing existing UI primitives, molecules, hooks, and utilities over writing ad-hoc markup or duplicating logic.

---

## 1. Mandatory Common UI Components

1. **`Typography` (`@/components/ui/typography`)**:
   - **MUST** use `<Typography variant="h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "p" | "lead" | "large" | "small" | "muted" | "help">` instead of raw HTML `<h1>`–`<h6>` or `<p>` for UI headings, card/section titles, empty/error copy, captions, and helper text.
   - Exceptions (allowed raw `<p>` / `<h*>`): rich-text/HTML article prose containers (`blog-article.tsx`, `rich-text-preview.tsx`) and zero-provider crash boundaries (`app/global-error.tsx`).
   - When adding `truncate` to `<Typography>`, also pass `whitespace-nowrap` (since `typographyVariants` sets `whitespace-pre-line`).
2. **Responsive Filter Bars (`ResponsiveFilterChips`, `FilterBar`)**:
   - Never build hand-rolled wrapping pill rows for status/stage/category filters when `ResponsiveFilterChips` (`@/components/molecules/responsive-filter-chips`) handles overflow cleanly across viewports.
3. **Data & Feedback Molecules / Organisms**:
   - Tables -> `DataTable` (`@/components/organisms/data-table`) with `useTableColumns`.
   - Empty states -> `EmptyState` (`@/components/molecules/empty-state`).
   - Error states -> `ErrorState` (`@/components/molecules/error-state`).
   - Status indicators -> `StatusBadge` (`@/components/molecules/status-badge`).
   - Copyable tokens/IDs -> `CopyableValue` (`@/components/molecules/copyable-value`).
   - Breadcrumbs -> `Breadcrumbs` (`@/components/molecules/breadcrumbs`).
   - Access gates -> `TenantPermissionGate` / `PlatformPermissionGate` (`@/features/tenants`, `@/features/platform`).
4. **Forms & Modals**:
   - Use `FormWrapper` + `Controlled*` fields from `@/components/molecules/forms` (never duplicate inline form labels/error markup or manual `<form>` state loops).
   - **Date & Time Inputs**: NEVER use raw HTML `<input type="date">`, `<input type="time">`, `<input type="datetime-local">`, or `<ControlledInput type="date|time|datetime-local">`. Inside forms use `ControlledDatePicker` (pass `includeTime` for date+time) or `ControlledTimePicker` from `@/components/molecules/forms`; outside forms use `DatePicker` / `TimePicker` from `@/components/ui/date-picker`.
   - Quick actions (`<= 4` fields) use `Dialog` or `Sheet`; multi-section forms (`> 4–5` fields) use a dedicated page.

---

## 2. Mandatory Common Utilities (Zero Duplication / DRY)

Before writing a helper, formatter, browser storage call, or route path, **check `src/lib/` and `src/config/` first**:

| Concern                           | Mandatory Shared Utility                                                                                                               | Forbidden Pattern                                                                               |
| :-------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------- |
| **Date / Time Formatting**        | `formatDate`, `formatDateOnly`, `formatDateTime`, `formatTimeOnly`, `formatRelativeTime`, `toDayjs` from `@/lib/format` (`@/lib/date`) | `new Date(...).toLocaleDateString()`, `.toLocaleTimeString()`, `new Date(...).toLocaleString()` |
| **Storage Size / Quota**          | `formatBytes`, `formatStorageLimit` from `@/lib/format`                                                                                | Inline `Math.round(bytes / 1024)` or `storageMb / 1024` formatting                              |
| **Currency**                      | `formatMinorCurrency` from `@/lib/format`                                                                                              | Inline `new Intl.NumberFormat(..., { style: "currency" })` copies                               |
| **localStorage / sessionStorage** | `clientStorage`, `clientSessionStorage` from `@/lib/storage`                                                                           | Raw `localStorage.*` / `sessionStorage.*`                                                       |
| **Cookies (Client)**              | `clientCookie` from `@/lib/storage`                                                                                                    | Raw `document.cookie` string parsing/assignment                                                 |
| **Routes & Tenant URLs**          | `ROUTES`, `TENANT_PATHS`, `PLATFORM_ROUTES` (`@/config/routes`), `useTenantHref` (`@/lib/tenancy`)                                     | Hardcoded `"/w/..."` or `"/platform/..."` URL strings                                           |
| **Errors & Classnames**           | `getErrorMessage` (`@/lib/api/errors`), `cn` (`@/lib/utils`)                                                                           | Duplicated Axios error unwrap branches or string-joined classNames                              |

---

## 3. DRY & Component Reusability Rules

1. **Rule of Two / Extraction**: If the same validation, data transformation, status map, badge renderer, or UI block appears in 2+ components or branches, extract a cohesive shared helper or sub-component in the appropriate layer (`lib/` for pure utilities, `components/` for generic UI, `features/<slice>/` for domain UI).
2. **Table-Driven Rendering**: Use typed lookup maps (`satisfies Record<Key, Config>`) instead of repetitive `if / else if / switch` blocks that differ only in labels, variants, or icons.
3. **Cohesive Hooks & Shared Queries**: Reuse existing TanStack Query options (`*QueryOptions`), invalidation helpers, `useDebounce`, `useSearchQueryParams`, `usePersistedTab`, and `useHydrated` instead of reimplementing hooks per feature.

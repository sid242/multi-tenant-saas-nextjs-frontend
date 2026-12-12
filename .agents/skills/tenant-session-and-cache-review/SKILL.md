---
name: tenant-session-and-cache-review
description: Review frontend platform and workspace authentication, permission gates, tenant switching, query caching, logout, or cross-tenant data leakage.
---

# Tenant session and cache review

Read .agents/rules/permissions-and-rbac.md and relevant sections of verify-platform-and-tenant-flows. Follow installed Next.js docs for affected APIs.

- Trace the affected page from src/proxy.ts or layout to permission gate, feature query/mutation, BFF route and backend contract. Use centralized routes and canonical permission keys. Hide unauthorized navigation/actions and provide accessible denied states on direct URLs; backend enforcement is mandatory.
- Keep tenant access and platform staff cookies, refresh flows and 401 redirects separate. Verify BFF path classification, same-origin mutation checks, safe return destinations and server-only secret handling. Never leak tokens into client bundles or logs.
- Verify cache identity is scoped to the active tenant/user where appropriate using existing query key patterns. On tenant switch, logout or identity change clear/invalidate relevant cache and client stores; prevent stale in-flight responses from showing another tenant's data. Do not copy server state into Zustand.
- Test one affected route with allowed/denied roles, direct URL entry, tenant A to tenant B switch (including stale response), logout and platform vs tenant 401 where relevant. Use targeted Vitest and only the relevant Playwright spec with local test accounts. Do not use production providers or regenerate snapshots to hide regressions.
- Report actual checks and unresolved backend dependencies. Do not change backend code from this checkout without explicit authorization.

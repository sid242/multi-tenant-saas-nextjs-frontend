---
name: api-contract-review
description: Review a changed frontend API integration, BFF proxy, response schema, or compatibility with the Express backend for a specific endpoint.
---

# API contract review — frontend

Use only when a request/response or integration boundary changes. Establish method, complete path, auth surface, tenant resolution, request params/body/query, success/error envelope, status codes and pagination. Read one comparable integration and its tests.

- Trace the consuming feature, Zod schema, query/mutation and src/app/api/ route or proxy, src/lib/api/http.ts or server backendFetch. Preserve status/error mapping, request IDs, cancellation and appropriate cookie/tenant headers.
- Check sibling multi-tenant-saas-nodejs-backend only if available; inspect the actual router mount, DTO and response helper. Do not guess missing fields or compensate by weakening validation.
- Prefer backward-compatible additive changes; identify any required coordinated rollout. Do not edit the sibling checkout unless authorized.
- Run targeted contract tests for success, invalid input, unauthenticated/forbidden and tenant mismatch where relevant; verify pagination/empty states for lists and mutation cache invalidation for writes. Use local test services and avoid live providers.
- Summarize the contract delta, files checked, compatibility, actual test results and unresolved dependencies. Stop when the scoped contract is verified.

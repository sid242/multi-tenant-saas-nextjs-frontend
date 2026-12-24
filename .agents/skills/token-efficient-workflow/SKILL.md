---
name: token-efficient-workflow
description: >-
  Context and token optimization workflow for Next.js frontend tasks: narrow code search,
  sliced reads, batched edits, and targeted-first verification.
---

# Token-Efficient Frontend Workflow

Use this skill to keep context lean and execution fast across multi-file frontend tasks.

---

## 1. Search Narrowly, Read Slices

- Locate symbols/routes first with targeted `rg` / `Select-String` instead of recursive directory dumps or reading whole files over ~200 lines.
- Read only the relevant line range (`StartLine` / `EndLine` <= 150 lines) around the component, schema, or hook you are changing.
- Never inspect `node_modules`, `.next`, `package-lock.json`, or unrelated `docs/` unless debugging a build or dependency issue.
- Load only the single `SKILL.md` that matches the task (`AGENTS.md` Section 8).

## 2. Batch Independent Operations

- Issue independent file reads, searches, and multi-file edits in parallel within a single turn.
- Keep edits local and concise; reuse existing primitives (`Typography`, `PageHeader`, `EmptyState`, `ErrorState`, `FormWrapper`) instead of inventing duplicate components.

## 3. Targeted-First Verification

- Format only explicitly modified files (`npx prettier --write <files>`).
- Run the single affected Vitest spec first (`npx vitest run src/path/to/file.test.tsx`) before running the full `npm run check` gate once at the final checkpoint.
- Capture long logs outside the repo if a command is noisy, and inspect only the first actionable failure and final summary lines.
- Finish with changed file links and exact observed verification results—never paste full file contents or redundant logs.

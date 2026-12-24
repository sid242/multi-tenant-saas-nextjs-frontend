---
name: anti-slop-ui
description: >-
  High-craft SaaS UI/UX design checklist eliminating generic AI templates, flat layouts,
  and mobile friction while enforcing BrixUI semantic OKLCH tokens and accessibility.
license: MIT
---

# Anti-Slop SaaS UI & UX Engineering

Adapted from `anti-slop-design` (`wwewtech/anti-slop-design`, MIT) via `sickn33/agentic-awesome-skills` and aligned to BrixUI + Tailwind CSS v4.

---

## 1. Visual Craft & Palette Discipline

- **Curated Semantic Surfaces**: Rely on warm/neutral layered OKLCH tokens (`bg-background`, `bg-card`, `bg-muted`, `border-border/80`, `shadow-specular`) rather than flat unlayered white/gray or generic purple-blob tropes.
- **Real Vector Icons Only**: Use `lucide-react` icons with consistent sizing; never place raw emojis inside buttons, cards, or navigation items.
- **Zero Fabricated Metrics**: Never invent fake uptime percentages, customer counts, or logos. Highlight verified capabilities, live counts, or real domain telemetry.
- **Uniform Typographic Authority**: Use `<Typography>` variants cleanly; avoid random italicized/gradient single-word headline gimmicks.

## 2. Layout & Mobile Ergonomics

- **Page-Level Controls**: Consolidate search, status filters, and primary create actions into a unified toolbar rather than scattering controls across every card.
- **Mobile-First Master/Detail Views**: On viewports `< lg`, never stack a tall list of 6+ selector cards above a detail matrix; render a compact mobile `<Select>` / switcher above the detail panel so selection updates are immediately visible.
- **Touch Targets & Dialog Ergonomics**: Ensure action buttons stack/wrap cleanly (`flex-col-reverse sm:flex-row`, `w-full sm:w-auto`), keep touch targets `>= 36px` (`size-9` / `h-10`), and constrain modals to `max-h-[92dvh]`.
- **Preserve Interactive State on Error**: Never reset form inputs (`methods.reset()`) until async mutations succeed; surface real backend error messages inline via `<Alert variant="destructive">`.

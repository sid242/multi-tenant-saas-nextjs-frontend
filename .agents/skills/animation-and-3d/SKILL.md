---
name: animation-and-3d
description: >-
  GSAP ScrollTrigger choreography, Three.js WebGL scenes, and 60fps/120fps frame-budget
  rules for Next.js App Router. Enforces reduced-motion, theme-token colors, and clean disposal.
license: MIT
---

# Animation, Motion Performance & 3D WebGL Architecture

Adapted with principles from `animation-performance` (Emil Kowalski, MIT) and `3d-web-experience` via `sickn33/agentic-awesome-skills`.

---

## 1. Frame Budget & Property Rules

- **Animate `transform` and `opacity` only** by default; avoid animating layout-triggering properties (`width`, `height`, `top`, `left`, `margin`).
- **Never write `transition: all`**: always specify explicit properties (`transition-[background-color,border-color,box-shadow,transform]`) to avoid accidental layout transitions.
- **Target 8ms frames (120Hz)**: keep main-thread work per animation tick tiny; write high-frequency coordinates directly to `ref.current.style` instead of triggering React `setState` inside `requestAnimationFrame`.
- **Reduced Motion First**: Guard every GSAP block with:
  ```ts
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;
  ```

## 2. GSAP Choreography & ScrollTrigger Rules

- **Scoped Cleanup**: Always wrap GSAP tweens inside `gsap.context(() => { ... }, containerRef)` inside `useEffect` and return `() => ctx.revert()`.
- **Never Strand Elements Invisible**:
  - For scroll-triggered entrances, always set `immediateRender: false` and `clearProps: "transform,opacity"` with `once: true` so SSR HTML, full-page screenshots, and Playwright runs with `animations: "disabled"` never leave sections at `opacity: 0`.
- **No Arbitrary `setTimeout` Sequencing**: Use GSAP timelines (`gsap.timeline`) or `stagger`, never `setTimeout`.

## 3. Three.js Interactive Canvas Rules

- **Design-Token Color Resolution (Zero Literal Hex)**:
  - Never hardcode `#...` hex strings (blocked by `npm run lint:design-tokens`).
  - Resolve CSS custom properties (`--primary`, `--foreground`, `--chart-2..5`) at runtime via a `1x1` offscreen 2D canvas `fillStyle` + `getImageData` into `THREE.Color.setRGB(r/255, g/255, b/255)`.
  - Observe `document.documentElement` (`class`, `style`) with `MutationObserver` so light/dark and tenant brand toggles update the 3D scene live.
- **ESLint `set-state-in-effect` Safety**:
  - If WebGL context creation fails in `useEffect`, defer fallback state via `window.requestAnimationFrame(() => setWebglUnsupported(true))` rather than synchronous `setState`.
- **Resource & Mobile Budgets**:
  - Cap pixel ratio at `Math.min(window.devicePixelRatio || 1, 2)`.
  - Use `ResizeObserver` for responsive sizing, `touch-none` on interactive canvases, accessible paired controls alongside 3D raycasting, and dispose all geometries, materials, observers, listeners, and `WebGLRenderer` on unmount.

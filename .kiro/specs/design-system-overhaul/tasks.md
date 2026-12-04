# Implementation Plan: Design System Overhaul

## Overview

Implement a unified token-driven design system across the AquaSense web app and mobile app. Work is grouped into five parent tasks: (1) web token foundation and theme infrastructure, (2) web component and CSS updates, (3) web layout and routing polish, (4) mobile token and component updates, and (5) a final checkpoint. Each task builds directly on the previous ones, ending with both surfaces fully wired to the token sheet.

## Tasks

- [x] 1. Web — Token foundation and theme infrastructure
  - [x] 1.1 Create `src/styles/tokens.css` with all CSS custom properties
    - Write the `:root` block with the full Spacing_Scale, Type_Scale, Brand_Palette aliases, Semantic_Colors (light), surface tokens (`--color-bg`, `--color-surface`, `--color-border`, `--color-text`, `--color-sub`, `--color-input-bg`), and all four Shadow_Tokens per the design spec
    - Write the `.dark` override block (dark surface palette, reduced `--shadow-color` opacity)
    - Write the `.sun` override block (high-contrast palette)
    - Add `transition: background-color 200ms ease, color 200ms ease` on `html` to animate theme switches
    - Document the WCAG AA contrast ratio for every foreground/background pair in an inline comment
    - _Requirements: 1.1, 1.3, 1.6, 7.7, 9.1_

  - [x] 1.2 Update `src/index.css` to import tokens and register keyframes
    - Add `@import "./styles/tokens.css"` as the first line of `index.css` (before the existing `@import "tailwindcss"`)
    - Extend the existing `@theme` block to expose all surface, semantic, and shadow CSS vars as Tailwind utility classes (`--color-surface`, `--color-bg`, `--color-text-token`, `--color-sub`, `--color-success`, `--color-warning`, `--color-danger`, `--color-info`, `--shadow-sm` through `--shadow-xl`, `--text-display`)
    - Add the `@keyframes shimmer` rule and `.animate-shimmer` utility class (1500 ms, left-to-right gradient sweep)
    - Add `@keyframes fade-in` and `.animate-fade-in` (150 ms opacity, used by FadeRoute)
    - Add `@keyframes modal-enter` and `.animate-modal-enter` (150 ms scale + opacity, used by Modal)
    - _Requirements: 1.1, 11.5, 12.4, 12.5, 13.3_

  - [x] 1.3 Create `src/context/ThemeContext.tsx` (ThemeProvider + useTheme)
    - Define `WebTheme = 'light' | 'dark' | 'sun'` and `ThemeCtx` interface
    - Implement `applyTheme(t)` that removes `dark`/`sun` classes from `document.documentElement` and adds the correct one
    - Implement `ThemeProvider`: reads `localStorage['aq-theme']` on init; falls back to `prefers-color-scheme`; writes to `localStorage` and calls `applyTheme` on every change; wraps `localStorage` access in `try/catch` for private-browsing safety
    - Export `useTheme()` hook
    - _Requirements: 1.4, 7.1, 7.2, 7.3, 7.4_

  - [x] 1.4 Add anti-flash inline script to `index.html` and update font loading
    - Insert a synchronous `<script>` block inside `<head>` (before `</head>`) that reads `localStorage['aq-theme']` and applies `dark` or `sun` class to `<html>` before first paint; wrap in `try/catch`
    - Confirm `<link rel="preconnect" href="https://fonts.googleapis.com">` is present (it is — verify only); confirm Inter weights 400–800 are loaded
    - _Requirements: 7.4, 5.7_

  - [x] 1.5 Wire ThemeProvider into `src/main.tsx`
    - Import `ThemeProvider` from `./context/ThemeContext`
    - Wrap the existing `<AuthProvider>…</AuthProvider>` tree inside `<ThemeProvider>` so all components can call `useTheme()`
    - _Requirements: 1.4, 7.2_

- [ ] 2. Web — Component and primitive updates
  - [x] 2.1 Update `src/components/ui.tsx` — dark-mode token classes on all primitives
    - `Card`: add `dark:border-border-token dark:bg-surface` and `hover:shadow-md` transition
    - `inputCls`: add `dark:border-border-token dark:bg-input-bg dark:text-text-token dark:placeholder:text-sub dark:focus:border-brand dark:focus:ring-brand/20`
    - `Fld`: add `error?: string` prop; render `<span className="mt-1 block text-xs text-red-600 dark:text-danger">` below the input when `error` is set; show `hint` only when no error
    - `Stat`: add `dark:border-border-token dark:bg-surface dark:text-text-token` classes
    - `PageHeader` h1: add `dark:text-text-token`
    - `Empty`: add `dark:border-slate-700 dark:bg-surface dark:text-text-token` classes
    - `Tabs` active tab: add `dark:bg-surface-raised dark:text-brand`; inactive: add `dark:text-sub dark:hover:text-text-token`
    - `LevelBadge` / `Notice`: replace hard-coded `emerald`/`amber`/`red` classes with semantic token equivalents via CSS vars where possible
    - `Th` / `Td`: add `dark:text-sub` / `dark:text-text-token` respectively
    - _Requirements: 7.5, 1.4, 11.1, 3.4_

  - [~] 2.2 Update `src/components/ui.tsx` — Button states (all four variants + all six states)
    - Add `active:scale-[0.97]` and `transition-all duration-150 ease-in-out` to the shared button base classes
    - Add `focus-visible:ring-2 focus-visible:ring-brand-500/60 focus-visible:outline-none` for keyboard Focus_Ring (≥ 2 px, meets WCAG AA)
    - Update variant class map with dark-mode overrides: `primary` → `dark:bg-brand-500 dark:hover:bg-brand-400`; `secondary` → `dark:bg-surface dark:text-text-token dark:border-border-token dark:hover:bg-surface-raised`; `danger` → `dark:bg-danger dark:hover:opacity-90`; `ghost` → `dark:text-sub dark:hover:bg-surface-raised`
    - Ensure `disabled` state renders `opacity-50 cursor-not-allowed pointer-events-none` (already partially done — verify `pointer-events-none` is present)
    - Ensure `loading` state: when `loading={true}` the button renders only the spinner and the click handler cannot fire (enforced by `disabled={disabled || loading}`)
    - Add `aria-label` requirement note in JSDoc: icon-only buttons must include `aria-label` and a `title` tooltip at the call site
    - _Requirements: 10.3, 10.8, 10.9, 2.2, 12.2_

  - [ ]* 2.3 Write property tests for Button disabled and loading states (Properties 4 & 5)
    - Install `fast-check` and `@testing-library/react` as dev dependencies if not present
    - Create `src/components/__tests__/ui.test.tsx`
    - **Property 4: Web Button disabled state blocks all click events**
    - **Validates: Requirements 10.8**
    - **Property 5: Web Button loading state prevents double submission**
    - **Validates: Requirements 10.9**
    - _Requirements: 10.8, 10.9_

  - [~] 2.4 Update `src/components/ui.tsx` — add Skeleton, SkeletonCard, SkeletonRow primitives
    - Add `Skeleton` component: `animate-shimmer` class, `rounded-xl`, dark-mode gradient (`dark:from-slate-700 dark:via-slate-600 dark:to-slate-700`), accepts optional `className` for sizing
    - Add `SkeletonCard` composite: wraps `Card` with three `Skeleton` rows
    - Add `SkeletonRow` composite: wraps three `Td` cells each containing a `Skeleton`
    - _Requirements: 11.5, 12.5_

  - [~] 2.5 Update `src/components/ui.tsx` — Modal: Escape key, entry animation, backdrop-blur, focus trap, dark mode
    - Add `useEffect` that listens for `keydown` and calls `onClose()` when `e.key === 'Escape'`; clean up listener on unmount
    - Add `backdrop-blur-sm` to the backdrop `div`
    - Replace hard-coded `bg-white` with `bg-white dark:bg-surface` on the modal panel
    - Add `animate-modal-enter` class to the panel `div`
    - Add `role="dialog" aria-modal="true" aria-labelledby="modal-title"` to the panel; add `id="modal-title"` to the `<h3>` title element
    - Add `focus-visible:ring-2 focus-visible:ring-brand-500/60` to the existing close button
    - _Requirements: 13.1, 13.3, 13.7, 13.8, 7.5_

  - [ ]* 2.6 Write property test for Empty component (Property 6)
    - In `src/components/__tests__/ui.test.tsx`
    - **Property 6: Empty component always renders all four required sub-elements**
    - **Validates: Requirements 11.7**
    - _Requirements: 11.7_

  - [~] 2.7 Update `src/index.css` — configure `react-hot-toast` Toaster token colors
    - In `Layout.tsx`, update `<Toaster>` to pass custom `toastOptions` that set `style` using CSS custom property values (`var(--color-success-bg)`, `var(--color-success)`, etc.) for both success and error variants, matching the 4000 ms / 6000 ms durations from the design spec
    - _Requirements: 11.3, 11.4_

- [ ] 3. Web — Layout, routing, and animation polish
  - [~] 3.1 Create `src/components/FadeRoute.tsx`
    - Implement `FadeRoute` component that uses `useLocation()` from `react-router-dom` as the React `key` on a wrapper `<div className="animate-fade-in">`
    - _Requirements: 12.4_

  - [~] 3.2 Update `src/components/Layout.tsx` — wrap Outlet, add theme toggle, dark sidebar
    - Import `FadeRoute` and wrap `<Outlet />` inside it in the `<main>` element
    - Import `useTheme` from `ThemeContext` and add the three-way theme toggle button group (light/dark/sun) to the sidebar footer, below the sign-out button, using the pill design from the design spec
    - Add `dark:bg-[#0b1220]` or token-equivalent class to the main layout wrapper's background (`bg-[#f5f0eb]` → reference `--color-bg`)
    - Add `dark:border-border-token` to the desktop sidebar border and mobile header border
    - Add `dark:bg-surface/90` to the mobile sticky header backdrop
    - _Requirements: 7.2, 12.4, 7.5_

  - [~] 3.3 Create `src/hooks/useCountUp.ts`
    - Implement `useCountUp(target: number, duration = 600): number`
    - Uses `useRef` for start timestamp; `requestAnimationFrame` loop; `easeOut` linear progress clamped to `[0, 1]`; calls `setValue(target)` on completion; cancels RAF on unmount
    - Returns `0` immediately when `target === 0`
    - _Requirements: 12.8_

  - [ ]* 3.4 Write property test for useCountUp (Property 7)
    - Create `src/hooks/__tests__/useCountUp.test.ts`
    - **Property 7: useCountUp value is bounded and monotonically non-decreasing**
    - **Validates: Requirements 12.8**
    - _Requirements: 12.8_

  - [~] 3.5 Update `src/pages/Dashboard.tsx` — apply useCountUp to stat tiles
    - Import `useCountUp` and use it in the `StatTile` component for numeric values: "Active Ponds", "Fish in Water" (biomass number), "Open Alerts", "Tasks Due"
    - Wrap each numeric value in `useCountUp(numericValue, 600)` so the displayed number animates up from 0 on first render
    - _Requirements: 12.8_

  - [~] 3.6 Checkpoint — ensure all web tests pass and dark mode renders correctly
    - Run `tsc --noEmit` to confirm no TypeScript errors
    - Manually verify (or run Vitest unit tests) that Button disabled/loading, Empty, and useCountUp behave correctly
    - Confirm dark mode toggle applies correct classes to `<html>` and persists across a page reload
    - Ensure all tests pass, ask the user if questions arise.

- [ ] 4. Mobile — Token file and component updates
  - [x] 4.1 Create `src/tokens.ts` in the mobile app (`/Users/bosst/Documents/aquasense/aquasense-mobile/src/tokens.ts`)
    - Export `SPACE` constant (Spacing_Scale, 4 dp base)
    - Export `TYPE` constant (all 8 type scale entries with `size`, `weight`, and `lh`)
    - Export `ELEVATION` constant (4 Elevation_Layer shadow prop objects using `Platform.select`)
    - Export `LIGHT`, `DARK`, `SUN` color constants with WCAG AA contrast inline comments as specified in the design doc
    - Export `Colors` type alias (`typeof LIGHT`)
    - _Requirements: 1.2, 1.3, 1.5, 9.3_

  - [ ]* 4.2 Write property tests for mobile token WCAG contrast and dark-mode distinctness (Properties 2 & 3)
    - Create `src/__tests__/tokens.test.ts` in the mobile app
    - Install `wcag-contrast` and `fast-check` if not present
    - **Property 2: WCAG AA contrast for all token foreground/background pairs (web and mobile)**
    - **Validates: Requirements 6.4, 6.5**
    - **Property 3: Dark-mode tokens are mutually distinct by role**
    - **Validates: Requirements 8.2**
    - _Requirements: 1.6, 6.4, 6.5, 8.2_

  - [x] 4.3 Update `SettingsProvider.tsx` in the mobile app to import from `tokens.ts`
    - Remove the inline `LIGHT`, `DARK`, and `SUN` constant definitions
    - Import `LIGHT`, `DARK`, `SUN`, and `Colors` from `../tokens`
    - Confirm `useTheme()` still returns `{ c: Colors, dark: boolean, … }` with the same interface so all existing consumers compile without change
    - _Requirements: 1.2, 1.5, 8.3_

  - [~] 4.4 Update `src/components/ui.tsx` in the mobile app — Skeleton, 44 dp tap targets, lineHeight fix
    - Add `Skeleton` component using `Animated.Value` with a 1200 ms opacity loop (`0.4 → 1.0 → 0.4`) and `useNativeDriver: true`; uses `c.border` as background color
    - Add `SkeletonCard` composite component matching the web equivalent structure
    - Raise any `Btn` size variant that currently renders less than 44 dp `minHeight` (the `small` variant at 40 dp) to `minHeight: 44`
    - Update the `T` component's `lineHeight` calculation: use `size * scale * 1.2` for heading variants (`title`, `h2`, `display`, `big`) and `size * scale * 1.4` for all others (`body`, `bold`, `small`, `label`)
    - Confirm `Btn` press animation uses `useNativeDriver: true`
    - _Requirements: 2.6, 11.6, 12.6, 5.6, 12.9_

  - [ ]* 4.5 Write property test for mobile tap target minimum (Property 1)
    - In `src/__tests__/tokens.test.ts` or a new `src/components/__tests__/ui.test.ts` in the mobile app
    - **Property 1: All mobile interactive elements meet 44 dp minimum tap target**
    - **Validates: Requirements 2.6**
    - _Requirements: 2.6_

- [~] 5. Final checkpoint — ensure all tests pass on both platforms
  - Run `tsc --noEmit` in the web app; fix any type errors introduced during the overhaul
  - Run all Vitest tests in the web app: `npx vitest --run`
  - Run all Jest tests in the mobile app
  - Confirm theme toggle persists across web app reloads (check `localStorage['aq-theme']`)
  - Confirm mobile app launches without a light-theme flash in dark/sun mode
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Sub-tasks marked with `*` are optional property-based and unit tests; they can be skipped for a faster MVP but are strongly recommended before shipping to production
- The web app uses Tailwind CSS v4 (CSS-first config via `@theme` in CSS, not `tailwind.config.ts`); all new utility classes must be declared inside the `@theme` block in `index.css`
- The mobile app paths are under `/Users/bosst/Documents/aquasense/aquasense-mobile`; task group 4 operates entirely in that directory
- `fast-check` property tests for the web run via Vitest (`npx vitest --run`); for mobile they run via Jest (`npx jest`)
- The `wcag-contrast` npm package (or equivalent) is required for Property 2 tests
- Toaster style changes (task 2.7) are made in `Layout.tsx`, not in a separate CSS file, because `react-hot-toast` accepts inline style objects
- Each task references the specific requirements clause(s) it satisfies for full traceability

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.3", "4.1"] },
    { "id": 2, "tasks": ["1.4", "1.5", "2.1", "4.2", "4.3"] },
    { "id": 3, "tasks": ["2.2", "2.4", "2.5", "3.1", "3.3", "4.4"] },
    { "id": 4, "tasks": ["2.3", "2.6", "2.7", "3.2", "3.4", "4.5"] },
    { "id": 5, "tasks": ["3.5"] },
    { "id": 6, "tasks": ["3.6"] }
  ]
}
```

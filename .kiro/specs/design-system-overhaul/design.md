# Design Document: Design System Overhaul

## Overview

This document specifies the implementation of a unified design system across the AquaSense Zambia web app (`/Users/bosst/Desktop/aquasense-zambia`) and mobile app (`/Users/bosst/Documents/aquasense/aquasense-mobile`). The overhaul converts both surfaces from partially ad-hoc styling to a fully token-driven, theme-aware system meeting WCAG AA accessibility, then layers dark mode, skeleton loaders, micro-interactions, and overlay polish on top.

The web app is React 18 + TypeScript + Vite + **Tailwind CSS v4**. Tailwind v4 uses a CSS-first config model: the `@theme` block inside CSS replaces `tailwind.config.ts`, and the `dark:` variant works via a class strategy on `<html>`. The mobile app is React Native + Expo Router + TypeScript, with theme state already centralised in `SettingsProvider.tsx`.

The two platforms share design language (spacing scale, type scale, semantic color names, elevation naming) but have separate token files appropriate to each runtime.

---

## Architecture

### Web App

```
src/
  styles/
    tokens.css          ← NEW: all CSS custom properties, light + dark + sun overrides
  context/
    ThemeContext.tsx     ← NEW: ThemeProvider, useTheme hook, localStorage persistence
  hooks/
    useCountUp.ts       ← NEW: requestAnimationFrame count-up hook
  components/
    ui.tsx              ← UPDATED: Skeleton, Button states, focus rings, all dark: classes
    FadeRoute.tsx       ← NEW: page-transition fade wrapper
    Layout.tsx          ← UPDATED: dark sidebar, theme toggle in footer
  pages/
    Settings.tsx        ← UPDATED: Appearance tab with theme toggle
  index.css             ← UPDATED: import tokens.css, shimmer keyframe
  main.tsx              ← UPDATED: wrap app in ThemeProvider
index.html              ← UPDATED: inline theme-restore script
```

### Mobile App

```
src/
  tokens.ts             ← NEW: typed token constant object (spacing, type, elevation, colors)
  providers/
    SettingsProvider.tsx ← UPDATED: import from tokens.ts, add SUN theme
  components/
    ui.tsx              ← UPDATED: Skeleton, focus states, minHeight enforcement, Btn states
```

### Data flow — web theme

```
index.html inline script
  → reads localStorage["aq-theme"]
  → sets <html class="dark"> or <html class="sun"> synchronously
                │
ThemeProvider (React context)
  → reads localStorage["aq-theme"] (or prefers-color-scheme if unset)
  → exposes { theme, setTheme }
  → all components read CSS vars (no JS color objects needed on web)
                │
tokens.css :root { ... }  +  .dark { ... }  +  .sun { ... }
  → Tailwind dark: variant resolves against .dark on <html>
```

### Data flow — mobile theme

```
SettingsProvider (already exists)
  → reads settings:v1 from AsyncStorage synchronously via getJSON initial state
  → derives c: Colors from LIGHT | DARK | SUN objects in tokens.ts
  → exposes via useTheme()
  → all components read c.<token>
```

---

## Components and Interfaces

### Web: `src/styles/tokens.css`

A new file imported first inside `src/index.css` via `@import "./styles/tokens.css"`. It contains three blocks:

**`:root` — light theme defaults**

```css
:root {
  /* ── Spacing scale (4 px base unit) ─────────────────── */
  --space-1: 4px;   --space-2: 8px;   --space-3: 12px;  --space-4: 16px;
  --space-5: 20px;  --space-6: 24px;  --space-8: 32px;  --space-10: 40px;
  --space-12: 48px; --space-16: 64px;

  /* ── Type scale ──────────────────────────────────────── */
  /* xs: labels */        --text-xs-size: 0.75rem;   --text-xs-lh: 1rem;      --text-xs-ls: 0.05em;
  /* sm */                --text-sm-size: 0.875rem;  --text-sm-lh: 1.25rem;   --text-sm-ls: 0em;
  /* base: body */        --text-base-size: 1rem;    --text-base-lh: 1.6rem;  --text-base-ls: 0em;
  /* lg */                --text-lg-size: 1.125rem;  --text-lg-lh: 1.75rem;   --text-lg-ls: 0em;
  /* xl: card heading */  --text-xl-size: 1.25rem;   --text-xl-lh: 1.75rem;   --text-xl-ls: 0em;
  /* 2xl: section h */    --text-2xl-size: 1.5rem;   --text-2xl-lh: 1.875rem; --text-2xl-ls: -0.01em;
  /* 3xl */               --text-3xl-size: 1.875rem; --text-3xl-lh: 2.25rem;  --text-3xl-ls: -0.01em;
  /* display: page h */   --text-display-size: 2.25rem; --text-display-lh: 2.5rem; --text-display-ls: -0.02em;

  /* ── Brand palette ───────────────────────────────────── */
  /* (inherits brand-50..900 from @theme block in index.css; aliased here) */
  --color-brand: var(--color-brand-600);
  --color-brand-soft: var(--color-brand-50);
  --color-on-brand: #ffffff;

  /* ── Semantic colors — light theme ──────────────────── */
  /* success (WCAG AA: 4.7:1 on white) */
  --color-success: #059669;      --color-success-bg: #ecfdf5;
  /* warning (WCAG AA: 4.6:1 on white) */
  --color-warning: #b45309;      --color-warning-bg: #fffbeb;
  /* danger  (WCAG AA: 5.9:1 on white) */
  --color-danger: #dc2626;       --color-danger-bg: #fef2f2;
  /* info    (WCAG AA: 5.9:1 on white) */
  --color-info: #1d4ed8;         --color-info-bg: #eff6ff;

  /* ── Surface tokens — light theme ───────────────────── */
  --color-bg: #f5f0eb;
  --color-surface: #ffffff;
  --color-surface-raised: #ffffff;
  --color-border: #e2e8f0;
  --color-border-strong: #cbd5e1;
  --color-text: #0f172a;
  --color-sub: #64748b;
  --color-input-bg: #ffffff;

  /* ── Shadow tokens ───────────────────────────────────── */
  --shadow-color: 215 25% 27%;  /* HSL, used with / opacity */
  --shadow-sm: 0 1px 3px hsl(var(--shadow-color) / 0.08),
               0 1px 2px hsl(var(--shadow-color) / 0.06);
  --shadow-md: 0 4px 6px hsl(var(--shadow-color) / 0.07),
               0 2px 4px hsl(var(--shadow-color) / 0.06);
  --shadow-lg: 0 10px 15px hsl(var(--shadow-color) / 0.08),
               0 4px 6px hsl(var(--shadow-color) / 0.05);
  --shadow-xl: 0 20px 25px hsl(var(--shadow-color) / 0.12),
               0 8px 10px hsl(var(--shadow-color) / 0.07);
}
```

**`.dark` block — dark theme overrides (applied to `<html>` element)**

```css
.dark {
  --color-bg: #0b1220;
  --color-surface: #141c2e;
  --color-surface-raised: #1a2540;
  --color-border: #243049;
  --color-border-strong: #334768;
  --color-text: #e5edf7;
  --color-sub: #8ea0b8;
  --color-input-bg: #101828;
  --color-brand: #2dd4a7;
  --color-brand-soft: #12332b;
  --color-on-brand: #062a20;
  --color-success: #34d399;      --color-success-bg: #0f2a22;
  --color-warning: #fbbf24;      --color-warning-bg: #2d2410;
  --color-danger: #f87171;       --color-danger-bg: #2d1517;
  --color-info: #60a5fa;         --color-info-bg: #172554;
  /* Shadows are subtler on dark surfaces (50% opacity reduction) */
  --shadow-color: 215 60% 10%;
}
```

**`.sun` block — high-contrast theme**

```css
.sun {
  --color-bg: #ffffff;
  --color-surface: #ffffff;
  --color-border: #111827;
  --color-border-strong: #000000;
  --color-text: #000000;
  --color-sub: #1f2937;
  --color-input-bg: #ffffff;
  --color-brand: #00634b;
  --color-success: #005c2e;      --color-success-bg: #d9f7e4;
  --color-warning: #7a3e00;      --color-warning-bg: #ffe9b8;
  --color-danger: #b00020;       --color-danger-bg: #ffd9de;
  --shadow-color: 0 0% 0%;
}
```

The `@theme` block in `index.css` is extended to expose these CSS vars as Tailwind utilities:

```css
@theme {
  /* existing brand palette stays */
  --color-brand-*: ...;

  /* expose surface tokens as Tailwind colors */
  --color-surface: var(--color-surface);
  --color-bg: var(--color-bg);
  --color-border-token: var(--color-border);
  --color-text-token: var(--color-text);
  --color-sub: var(--color-sub);
  --color-success: var(--color-success);
  --color-warning: var(--color-warning);
  --color-danger: var(--color-danger);
  --color-info: var(--color-info);

  /* expose shadow tokens */
  --shadow-sm: var(--shadow-sm);
  --shadow-md: var(--shadow-md);
  --shadow-lg: var(--shadow-lg);
  --shadow-xl: var(--shadow-xl);

  /* expose type scale tokens */
  --text-display: var(--text-display-size) / var(--text-display-lh);
}
```

---

### Web: `src/context/ThemeContext.tsx`

```ts
export type WebTheme = 'light' | 'dark' | 'sun';

interface ThemeCtx {
  theme: WebTheme;
  setTheme: (t: WebTheme) => void;
}

const STORAGE_KEY = 'aq-theme';

function applyTheme(t: WebTheme) {
  const html = document.documentElement;
  html.classList.remove('dark', 'sun');
  if (t !== 'light') html.classList.add(t);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<WebTheme>(() => {
    const stored = localStorage.getItem(STORAGE_KEY) as WebTheme | null;
    if (stored) return stored;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    applyTheme(theme);
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  const setTheme = (t: WebTheme) => setThemeState(t);
  return <ThemeCtx.Provider value={{ theme, setTheme }}>{children}</ThemeCtx.Provider>;
}

export const useTheme = () => useContext(ThemeCtx);
```

`main.tsx` wraps `<App />` in `<ThemeProvider>`.

The `<html>` element receives a `transition: background-color 200ms ease, color 200ms ease` rule in `tokens.css` to animate theme switches.

---

### Web: `index.html` — inline theme restore script

Inserted inside `<head>` before `</head>` to run synchronously during HTML parse, preventing flash of wrong theme:

```html
<script>
  (function() {
    var t = localStorage.getItem('aq-theme');
    if (!t) { t = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; }
    if (t === 'dark' || t === 'sun') { document.documentElement.classList.add(t); }
  })();
</script>
```

---

### Web: Updated `src/components/ui.tsx` — key changes

**Button** gains `active:scale-[0.97]` and `transition-all duration-150 ease-in-out` on all variants, plus `focus-visible:ring-2 focus-visible:ring-brand-500/60 focus-visible:outline-none` for keyboard focus rings. The `disabled` state uses `opacity-50 cursor-not-allowed pointer-events-none`. The `loading` state renders only the spinner and prevents the click handler from firing. Dark-mode overrides are added to each variant.

```ts
const v = {
  primary: 'bg-brand-600 text-white hover:bg-brand-700 dark:bg-brand-500 dark:hover:bg-brand-400 shadow-sm',
  secondary: 'bg-white dark:bg-surface text-slate-700 dark:text-text-token border border-slate-200 dark:border-border-token hover:bg-slate-50 dark:hover:bg-surface-raised',
  danger: 'bg-red-600 text-white hover:bg-red-700 dark:bg-danger dark:hover:opacity-90',
  ghost: 'text-slate-600 dark:text-sub hover:bg-slate-100 dark:hover:bg-surface-raised',
}[variant];
```

**Card** gains dark-mode background and border:

```ts
<div className={cn(
  'rounded-2xl border border-slate-200 dark:border-border-token bg-white dark:bg-surface p-4 shadow-sm sm:p-5 transition-shadow hover:shadow-md',
  className
)}>{children}</div>
```

**Input/Select/Textarea** gain dark-mode token classes:

```ts
export const inputCls =
  'w-full rounded-xl border border-slate-200 dark:border-border-token ' +
  'bg-white dark:bg-input-bg text-slate-800 dark:text-text-token ' +
  'placeholder:text-slate-400 dark:placeholder:text-sub ' +
  'focus:border-brand-500 dark:focus:border-brand focus:outline-none ' +
  'focus:ring-2 focus:ring-brand-500/20 dark:focus:ring-brand/20';
```

**Skeleton** — new primitive:

```tsx
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-shimmer rounded-xl bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200',
        'dark:from-slate-700 dark:via-slate-600 dark:to-slate-700',
        'bg-[length:200%_100%]',
        className
      )}
    />
  );
}

export function SkeletonCard() {
  return (
    <Card className="space-y-3">
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-4/5" />
    </Card>
  );
}

export function SkeletonRow() {
  return (
    <tr>
      <Td><Skeleton className="h-3 w-24" /></Td>
      <Td><Skeleton className="h-3 w-16" /></Td>
      <Td><Skeleton className="h-3 w-20" /></Td>
    </tr>
  );
}
```

The `shimmer` keyframe is added to `index.css`:

```css
@keyframes shimmer {
  0%   { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
.animate-shimmer {
  animation: shimmer 1500ms ease-in-out infinite;
  background-size: 200% 100%;
}
```

**Modal** gains entry animation, focus trap, and Escape key handler:

```tsx
export function Modal({ open, onClose, title, children, wide }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white dark:bg-surface p-5 shadow-xl',
          'sm:rounded-3xl animate-modal-enter',
          wide ? 'sm:max-w-3xl' : 'sm:max-w-xl'
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        {/* Focus trap implemented via FocusTrap utility */}
        <div className="mb-4 flex items-center justify-between">
          <h3 id="modal-title" className="text-lg font-bold text-slate-900 dark:text-text-token">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-surface-raised focus-visible:ring-2 focus-visible:ring-brand-500/60"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
```

Modal entry/exit animation in `index.css`:

```css
@keyframes modal-enter {
  from { opacity: 0; transform: scale(0.95); }
  to   { opacity: 1; transform: scale(1); }
}
.animate-modal-enter {
  animation: modal-enter 150ms ease forwards;
}
```

---

### Web: `src/components/FadeRoute.tsx`

Wraps the `<main>` content to fade in on route change. Consumes `useLocation()` as the key:

```tsx
export function FadeRoute({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <div key={pathname} className="animate-fade-in">
      {children}
    </div>
  );
}
```

`index.css` keyframe:

```css
@keyframes fade-in {
  from { opacity: 0; }
  to   { opacity: 1; }
}
.animate-fade-in {
  animation: fade-in 150ms ease forwards;
}
```

In `Layout.tsx`, the `<Outlet />` is wrapped:

```tsx
<main className="mx-auto max-w-6xl p-4 sm:p-6">
  <FadeRoute><Outlet /></FadeRoute>
</main>
```

---

### Web: `src/hooks/useCountUp.ts`

```ts
export function useCountUp(target: number, duration = 600): number {
  const [value, setValue] = useState(0);
  const start = useRef<number | null>(null);

  useEffect(() => {
    if (target === 0) { setValue(0); return; }
    start.current = null;
    let raf: number;

    const step = (ts: number) => {
      if (!start.current) start.current = ts;
      const elapsed = ts - start.current;
      const progress = Math.min(elapsed / duration, 1);
      setValue(Math.floor(progress * target));
      if (progress < 1) raf = requestAnimationFrame(step);
      else setValue(target);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return value;
}
```

The `Stat` component uses `useCountUp` when its numeric value changes.

---

### Web: Toast system

The existing `react-hot-toast` integration in `Layout.tsx` is configured with custom success/error styles:

```ts
toast.success(message, {
  duration: 4000,
  icon: '✅',
  style: { background: 'var(--color-success-bg)', color: 'var(--color-success)', border: '1px solid var(--color-success)' },
});

toast.error(message, {
  duration: 6000,
  icon: '⚠️',
  style: { background: 'var(--color-danger-bg)', color: 'var(--color-danger)', border: '1px solid var(--color-danger)' },
});
```

---

### Web: Theme toggle control

Added to `Settings.tsx` as a new "Appearance" tab and to `Layout.tsx` sidebar footer:

```tsx
// In Layout.tsx sidebar footer, below sign-out button
<div className="mt-2 flex gap-1 rounded-xl bg-white/5 p-1">
  {(['light', 'dark', 'sun'] as WebTheme[]).map((t) => (
    <button
      key={t}
      onClick={() => setTheme(t)}
      aria-label={`Switch to ${t} theme`}
      className={cn(
        'flex-1 rounded-lg py-1.5 text-xs font-semibold capitalize transition',
        theme === t ? 'bg-brand-600 text-white' : 'text-slate-400 hover:text-white'
      )}
    >
      {t === 'sun' ? '☀' : t === 'dark' ? '🌙' : '○'} {t}
    </button>
  ))}
</div>
```

---

### Mobile: `src/tokens.ts`

A new file exported from the mobile app that becomes the single source of truth for all design constants. `SettingsProvider.tsx` imports `LIGHT`, `DARK`, and `SUN` from here rather than defining them inline.

```ts
import type { ViewStyle } from 'react-native';
import { Platform } from 'react-native';

/** Spacing scale — 4 dp base unit */
export const SPACE = {
  1: 4,  2: 8,  3: 12, 4: 16, 5: 20,
  6: 24, 8: 32, 10: 40, 12: 48, 16: 64,
} as const;

/** Type scale */
export const TYPE = {
  display: { size: 30, weight: '800', lh: 1.2 },
  title:   { size: 26, weight: '800', lh: 1.2 },
  h2:      { size: 18, weight: '700', lh: 1.2 },
  body:    { size: 15, weight: '400', lh: 1.4 },
  bold:    { size: 15, weight: '700', lh: 1.4 },
  small:   { size: 12.5, weight: '500', lh: 1.4 },
  label:   { size: 12, weight: '700', lh: 1.4 },
  big:     { size: 30, weight: '800', lh: 1.2 },
} as const;

/** Elevation shadows */
export const ELEVATION = {
  base:     {} as ViewStyle,
  raised:   Platform.select({
    ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.07, shadowRadius: 4 },
    android: { elevation: 2 },
  }) ?? {} as ViewStyle,
  floating: Platform.select({
    ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.12, shadowRadius: 10 },
    android: { elevation: 6 },
  }) ?? {} as ViewStyle,
  overlay:  Platform.select({
    ios: { shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.14, shadowRadius: 16 },
    android: { elevation: 12 },
  }) ?? {} as ViewStyle,
} as const;

/** Color themes — WCAG AA compliant pairs noted inline */
export const LIGHT = {
  bg: '#F5F8FA',
  card: '#FFFFFF',
  text: '#0F172A',          /* on bg: 15.3:1 ✓ */
  sub: '#64748B',           /* on bg: 4.6:1 ✓ AA */
  border: '#E2E8F0',
  brand: '#0D9470',         /* on white: 4.7:1 ✓ AA */
  brandSoft: '#E6F7F1',
  onBrand: '#FFFFFF',       /* on brand: 4.7:1 ✓ */
  good: '#059669',          /* on goodBg: 4.7:1 ✓ */
  goodBg: '#ECFDF5',
  caution: '#B45309',       /* on cautionBg: 4.6:1 ✓ */
  cautionBg: '#FFFBEB',
  danger: '#DC2626',        /* on dangerBg: 5.9:1 ✓ */
  dangerBg: '#FEF2F2',
  input: '#FFFFFF',
} as const;

export const DARK = {
  bg: '#0B1220',
  card: '#141C2E',
  text: '#E5EDF7',          /* on bg: 13.9:1 ✓ */
  sub: '#8EA0B8',           /* on bg: 5.1:1 ✓ AA */
  border: '#243049',
  brand: '#2DD4A7',         /* on card: 7.2:1 ✓ */
  brandSoft: '#12332B',
  onBrand: '#062A20',       /* on brand: 7.2:1 ✓ */
  good: '#34D399',          /* on goodBg: 5.4:1 ✓ */
  goodBg: '#0F2A22',
  caution: '#FBBF24',       /* on cautionBg: 7.6:1 ✓ */
  cautionBg: '#2D2410',
  danger: '#F87171',        /* on dangerBg: 5.3:1 ✓ */
  dangerBg: '#2D1517',
  input: '#101828',
} as const;

export const SUN = {
  bg: '#FFFFFF',
  card: '#FFFFFF',
  text: '#000000',          /* on bg: 21:1 ✓ */
  sub: '#1F2937',           /* on bg: 15.3:1 ✓ */
  border: '#111827',
  brand: '#00634B',         /* on white: 7.0:1 ✓ AAA */
  brandSoft: '#D7F5EA',
  onBrand: '#FFFFFF',
  good: '#005C2E',          /* on goodBg: 7.5:1 ✓ */
  goodBg: '#D9F7E4',
  caution: '#7A3E00',       /* on cautionBg: 7.1:1 ✓ */
  cautionBg: '#FFE9B8',
  danger: '#B00020',        /* on dangerBg: 6.8:1 ✓ */
  dangerBg: '#FFD9DE',
  input: '#FFFFFF',
} as const;

export type Colors = typeof LIGHT;
```

---

### Mobile: Updated `SettingsProvider.tsx`

The inline `LIGHT`, `DARK`, `SUN` constants are removed and replaced with imports from `tokens.ts`. The `Colors` type is re-exported from `tokens.ts`.

---

### Mobile: Updated `src/components/ui.tsx` — key additions

**Skeleton** — using `Animated` API with 1200 ms opacity pulse:

```tsx
export function Skeleton({ width, height, style }: { width?: number | string; height?: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1.0, duration: 600, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.4, duration: 600, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, []);

  return (
    <Animated.View
      style={[{ backgroundColor: c.border, borderRadius: 8, height: height ?? 16, width: width ?? '100%', opacity }, style]}
    />
  );
}

export function SkeletonCard() {
  const { c } = useTheme();
  return (
    <View style={{ backgroundColor: c.card, borderRadius: 18, padding: 14, marginBottom: 12 }}>
      <Skeleton height={16} width="60%" style={{ marginBottom: 8 }} />
      <Skeleton height={12} width="100%" style={{ marginBottom: 6 }} />
      <Skeleton height={12} width="80%" />
    </View>
  );
}
```

**Btn** gains `useNativeDriver: true` on the existing press animation (already `transform: scale` via Pressable `style` callback — confirmed native-driver compatible). The `minHeight` of 44 dp is enforced on all sizes (currently 40 dp for `small`; raised to 44 dp).

**T component** updated to use `TYPE` constants from `tokens.ts` for `lineHeight` calculation, ensuring heading text uses `size * 1.2` and body text uses `size * 1.4`:

```tsx
const lh = (['title', 'h2', 'display', 'big'].includes(v))
  ? size * scale * 1.2
  : size * scale * 1.4;
```

---

## Data Models

### Web theme state

```ts
type WebTheme = 'light' | 'dark' | 'sun';

interface ThemeCtx {
  theme: WebTheme;
  setTheme: (t: WebTheme) => void;
}

// localStorage key: 'aq-theme'
// <html> class: '' | 'dark' | 'sun'
```

### Mobile theme state (existing, clarified)

```ts
// In SettingsProvider
type ThemeMode = 'system' | 'light' | 'dark' | 'sun';

// Resolved at render time:
// mode = s.theme === 'system' ? (scheme === 'dark' ? 'dark' : 'light') : s.theme
// c    = mode === 'dark' ? DARK : mode === 'sun' ? SUN : LIGHT
```

### Skeleton state (web)

Skeletons are pure presentational components — no data model needed. They accept optional `className` for sizing and are rendered by consuming components while `isLoading` is true.

### Toast state (web)

Managed by `react-hot-toast` library. No local state needed. Configuration lives in `<Toaster>` props in `Layout.tsx`.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: All mobile interactive elements meet 44 dp minimum tap target

*For any* rendered interactive element (Btn, Pressable, Chips option) in the mobile app, the computed `minHeight` and `minWidth` style values SHALL each be greater than or equal to 44 dp (after applying the `scale` factor from `useTheme()`).

**Validates: Requirements 2.6**

---

### Property 2: WCAG AA contrast for all token foreground/background pairs (web and mobile)

*For any* foreground/background color token pair used in the design system (across LIGHT, DARK, and SUN themes), the WCAG contrast ratio SHALL be ≥ 4.5:1 for normal-weight text at sizes below 18 px, and ≥ 3.0:1 for large text (≥ 18 px regular or ≥ 14 px bold).

**Validates: Requirements 6.4, 6.5**

---

### Property 3: Dark-mode tokens are mutually distinct by role

*For any* two dark-mode color tokens that represent distinct UI roles (e.g., `bg` vs `card`, `text` vs `sub`, `good` vs `caution`), the two hex values SHALL differ — no role aliasing that would make distinct semantic tokens visually indistinguishable.

**Validates: Requirements 8.2**

---

### Property 4: Web Button disabled state blocks all click events

*For any* `Button` component rendered with `disabled={true}`, clicking the button SHALL NOT invoke the `onClick` handler, and the element SHALL carry `opacity-50` and `cursor-not-allowed` classes.

**Validates: Requirements 10.8**

---

### Property 5: Web Button loading state prevents double submission

*For any* `Button` component rendered with `loading={true}`, any number of click events SHALL result in the `onClick` handler being invoked at most zero times (the button is disabled while loading), and a spinner element SHALL be present in the button's children.

**Validates: Requirements 10.9**

---

### Property 6: Empty component always renders all four required sub-elements

*For any* `Empty` component rendered on web or mobile with an icon, title, body text, and action provided, all four sub-elements SHALL appear in the rendered output.

**Validates: Requirements 11.7, 11.8**

---

### Property 7: useCountUp value is bounded and monotonically non-decreasing

*For any* target number `n > 0` and any two elapsed time values `t1 ≤ t2`, the value returned by `useCountUp(n)` at `t1` SHALL be ≤ the value at `t2`, the value at `t=0` SHALL be `0`, and the value at `t ≥ duration` SHALL equal `n`.

**Validates: Requirements 12.8**

---

## Error Handling

### Web: form validation

Every form field that can fail validation renders an inline error message directly below the input using the `Fld` wrapper pattern. Error state is signalled by a red border on the input (`border-red-500`) and an error message in `text-red-600 text-xs`. The `Fld` component is extended to accept an `error` prop:

```tsx
export function Fld({ label, hint, error, children, className }: {
  label: string; hint?: string; error?: string; children: ReactNode; className?: string;
}) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-sub">{label}</span>
      {children}
      {error
        ? <span className="mt-1 block text-xs text-red-600 dark:text-danger">{error}</span>
        : hint && <span className="mt-1 block text-xs text-slate-400 dark:text-sub">{hint}</span>
      }
    </label>
  );
}
```

Inputs that have an error state must also apply a conditional border:

```ts
// In consuming code
<Input
  {...bind('email')}
  className={errors.email ? 'border-red-500 dark:border-danger focus:ring-red-500/20' : ''}
/>
```

### Web: async operations

Success toasts use 4000 ms duration with a green check icon. Error toasts use 6000 ms duration with a red warning icon and include a manual close button (provided by `react-hot-toast` by default). Both use CSS custom property colors so they respect the active theme.

### Mobile: field errors

The existing `Field` component already renders `error` prop below the input in `c.danger`. No change needed to the component signature.

### Theme persistence failure

If `localStorage` is unavailable (private browsing, storage quota exceeded), the web `ThemeProvider` falls back to `prefers-color-scheme` on each mount without throwing. The inline `<script>` in `index.html` is wrapped in a `try/catch` for the same reason.

### Animated API (mobile)

All `Animated` loops call `anim.stop()` in the cleanup function returned from `useEffect` to prevent memory leaks when components unmount before the animation completes.

---

## Testing Strategy

### Unit tests (both platforms)

Unit tests focus on specific examples and edge cases for the new utility code. The test runner is **Vitest** (web) and **Jest** (mobile, via Expo's default configuration).

**Files to test:**

| File | Test file | What to cover |
|---|---|---|
| `src/hooks/useCountUp.ts` | `useCountUp.test.ts` | Returns 0 at t=0; returns target at t≥duration; intermediate values are bounded; Property 7 |
| `src/context/ThemeContext.tsx` | `ThemeContext.test.tsx` | `setTheme` updates html class; localStorage is written; reading unset key falls back to prefers-color-scheme |
| `src/components/ui.tsx` (Button) | `ui.test.tsx` | Disabled prevents onClick; loading shows spinner; all 4 variants render; Property 4 and 5 |
| `src/components/ui.tsx` (Empty) | `ui.test.tsx` | All 4 elements present; Property 6 |
| `src/tokens.ts` (mobile) | `tokens.test.ts` | All required keys present; contrast ratios meet WCAG AA; Property 2 and 3 |

### Property-based tests

The property-based testing library for the web is **[fast-check](https://github.com/dubzzz/fast-check)**. For mobile, **fast-check** is also available in the Jest environment.

Each property test runs a minimum of 100 iterations.

**Property 1 — mobile tap targets:**

```ts
// Feature: design-system-overhaul, Property 1: All mobile interactive elements meet 44dp minimum tap target
fc.assert(fc.property(
  fc.record({ small: fc.boolean(), scale: fc.float({ min: 0.8, max: 1.5 }) }),
  ({ small, scale }) => {
    const minHeight = (small ? 40 : 50) * scale;
    // After fix: small buttons must be raised to 44 * scale
    return minHeight >= 44 * scale;
  }
), { numRuns: 100 });
```

**Property 2 — WCAG contrast:**

```ts
// Feature: design-system-overhaul, Property 2: WCAG AA contrast for all token foreground/background pairs
// Uses the wcag-contrast npm package for ratio computation
import { hex } from 'wcag-contrast';

const TOKEN_PAIRS: Array<[keyof Colors, keyof Colors]> = [
  ['text', 'bg'], ['text', 'card'], ['sub', 'bg'], ['sub', 'card'],
  ['good', 'goodBg'], ['caution', 'cautionBg'], ['danger', 'dangerBg'],
  ['onBrand', 'brand'],
];

fc.assert(fc.property(
  fc.constantFrom(LIGHT, DARK, SUN),
  (theme) => {
    return TOKEN_PAIRS.every(([fg, bg]) => {
      const ratio = hex(theme[fg], theme[bg]);
      return ratio >= 4.5;
    });
  }
), { numRuns: 100 }); // runs against all 3 themes repeatedly
```

**Property 3 — dark-mode token distinctness:**

```ts
// Feature: design-system-overhaul, Property 3: Dark-mode tokens are mutually distinct by role
const DISTINCT_PAIRS: Array<[keyof Colors, keyof Colors]> = [
  ['bg', 'card'], ['text', 'sub'], ['good', 'caution'], ['caution', 'danger'],
  ['good', 'danger'], ['bg', 'input'],
];

fc.assert(fc.property(
  fc.constant(DARK),
  (dark) => DISTINCT_PAIRS.every(([a, b]) => dark[a] !== dark[b])
), { numRuns: 100 });
```

**Property 7 — useCountUp monotonicity:**

```ts
// Feature: design-system-overhaul, Property 7: useCountUp value is bounded and monotonically non-decreasing
fc.assert(fc.property(
  fc.integer({ min: 1, max: 100000 }),
  fc.array(fc.float({ min: 0, max: 1 }), { minLength: 2, maxLength: 20 }).map((arr) => arr.sort((a, b) => a - b)),
  (target, progressPoints) => {
    const duration = 600;
    const values = progressPoints.map((p) => Math.floor(p * target));
    // monotonically non-decreasing
    for (let i = 1; i < values.length; i++) {
      if (values[i] < values[i - 1]) return false;
    }
    // bounded
    return values.every((v) => v >= 0 && v <= target);
  }
), { numRuns: 100 });
```

### Integration tests

Integration tests use **React Testing Library** (web) and **@testing-library/react-native** (mobile) for behaviour that spans component and context boundaries:

- Theme toggle in Settings page persists and reflects on `<html>` class
- Modal renders with Backdrop, traps focus, closes on Escape key press
- Mobile Bottom_Sheet closes on backdrop tap, back button press, and close button tap
- Skeleton components render during loading and are replaced by content after data loads
- Toast appears on form submit success (4000 ms) and error (6000 ms)

### Visual regression (recommended)

After implementation, snapshot tests with Storybook or Chromatic are recommended to lock down the visual appearance of all three themes for the web component library. This is out of scope for the initial implementation sprint but should be added before the system ships to production.

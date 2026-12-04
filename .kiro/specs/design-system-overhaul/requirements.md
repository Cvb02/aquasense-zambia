# Requirements Document

## Introduction

AquaSense is a pond aquaculture management platform delivered as a React web app (Tailwind CSS v4) and a React Native mobile app (Expo). This design system overhaul standardises all visual and interaction patterns across both surfaces so that every screen communicates hierarchy clearly, every interactive element signals affordance unambiguously, and every interface mode (light, dark, high-contrast "sun") renders with accessible contrast and consistent spacing. The overhaul covers eleven distinct design pillars: affordances & signifiers, visual hierarchy, grids & spacing, typography, color theory, dark mode, shadows & elevation, icons & buttons, feedback & states, micro-interactions, and overlays.

## Glossary

- **Web_App**: The React + TypeScript + Vite + Tailwind CSS v4 application at `/Users/bosst/Desktop/aquasense-zambia`.
- **Mobile_App**: The React Native + Expo (Expo Router) application at `/Users/bosst/Documents/aquasense/aquasense-mobile`.
- **Design_Token**: A named, platform-agnostic design constant (color, spacing step, shadow level, type size) defined once and referenced everywhere.
- **Token_Sheet**: The single source-of-truth file (CSS custom properties on web; a TypeScript object on mobile) that declares all Design_Tokens.
- **Theme**: A named variant of the Token_Sheet — `light`, `dark`, or `sun` (high-contrast).
- **Type_Scale**: The ordered set of font size / line-height / letter-spacing combinations: `xs`, `sm`, `base`, `lg`, `xl`, `2xl`, `3xl`, `display`.
- **Spacing_Scale**: The ordered set of spacing values built on a 4 px base unit: `1`=4 px, `2`=8 px, `3`=12 px, `4`=16 px, `5`=20 px, `6`=24 px, `8`=32 px, `10`=40 px, `12`=48 px, `16`=64 px.
- **Elevation_Layer**: A named level in the shadow stack — `base` (page), `raised` (cards), `floating` (dropdowns, tooltips), `overlay` (modals, bottom sheets).
- **Shadow_Token**: A Design_Token that maps an Elevation_Layer to a CSS box-shadow (web) or React Native shadow props (mobile).
- **Semantic_Color**: A Design_Token whose name encodes intent — `color-success`, `color-warning`, `color-danger`, `color-info` — rather than a raw hue.
- **Brand_Palette**: The set of tinted and shaded steps for the primary brand hue (web: brand-50 … brand-900; mobile: equivalent token set).
- **WCAG_AA**: Web Content Accessibility Guidelines 2.1 Level AA — minimum contrast ratio of 4.5:1 for normal text, 3:1 for large text and UI components.
- **Interactive_Element**: Any element that responds to click, tap, keyboard, or touch input — buttons, links, form fields, chips, tabs, nav items, checkboxes, toggles.
- **Focus_Ring**: A clearly visible outline applied to an Interactive_Element on keyboard focus.
- **Skeleton_Loader**: A placeholder UI element that mimics the shape of loading content via an animated shimmer, replacing a spinner where layout is known.
- **Micro_Interaction**: A short (≤ 300 ms), purposeful animation that provides immediate feedback for a user action — hover lift, button press scale, page fade, accordion expand.
- **Toast**: A transient, dismissible notification message rendered at the top (web) or bottom (mobile) of the viewport.
- **Bottom_Sheet**: A mobile overlay panel that slides up from the bottom of the screen, used for contextual actions and forms.
- **Backdrop**: A semi-transparent scrim that sits behind a Modal or Bottom_Sheet to dim background content.
- **State**: One of the interactive conditions of an Interactive_Element — `default`, `hover`, `focus`, `active`, `disabled`, `loading`.

---

## Requirements

### Requirement 1: Design Token Foundation

**User Story:** As a developer, I want a single source-of-truth token sheet for each platform, so that design changes propagate consistently without hunting through individual component files.

#### Acceptance Criteria

1. THE Web_App SHALL define all Design_Tokens as CSS custom properties inside a `:root` block within a dedicated `src/styles/tokens.css` file imported before any component styles.
2. THE Mobile_App SHALL define all Design_Tokens as a TypeScript constant object exported from `src/tokens.ts`, consumed by `SettingsProvider.tsx` to populate Theme color maps.
3. THE Token_Sheet SHALL declare Design_Tokens for every Spacing_Scale step, every Type_Scale step (font-size, line-height, letter-spacing), every Elevation_Layer Shadow_Token, every Brand_Palette step, every Semantic_Color in both a foreground and a background variant, and all three Themes (light, dark, sun).
4. WHEN a Theme is active, THE Web_App SHALL apply the corresponding set of CSS custom property overrides on the `<html>` element so that all components reference theme variables rather than hard-coded hex values.
5. WHEN a Theme is active, THE Mobile_App SHALL supply the corresponding color object through `useTheme()` so that all components reference `c.<token>` rather than hard-coded hex values.
6. THE Token_Sheet SHALL document the WCAG_AA contrast ratio for every foreground/background color pair in a comment co-located with the token definition.

---

### Requirement 2: Affordances & Signifiers

**User Story:** As a user, I want every interactive element to visually communicate that it can be clicked or tapped, so that I can navigate the interface confidently without trial and error.

#### Acceptance Criteria

1. THE Web_App SHALL apply `cursor: pointer` to all Interactive_Elements that are not native `<button>` or `<a>` elements.
2. WHEN an Interactive_Element receives keyboard focus, THE Web_App SHALL render a Focus_Ring of at least 2 px solid with a color that meets WCAG_AA contrast against the element's background.
3. WHEN an Interactive_Element receives keyboard focus, THE Mobile_App SHALL render a visible highlight border or background shift meeting WCAG_AA contrast.
4. THE Web_App SHALL ensure every `<a>` link element is visually distinguishable from surrounding body text — through underline, color difference, or weight difference of at least one step — without relying on color alone.
5. THE Web_App SHALL style checkbox and radio inputs with a visible checked indicator that uses `color-brand-600` on a white background and renders at a minimum 20 × 20 px touch target.
6. THE Mobile_App SHALL apply a minimum tappable area of 44 × 44 dp to all Interactive_Elements, enforced via `minHeight` / `minWidth` or `hitSlop`.

---

### Requirement 3: Visual Hierarchy

**User Story:** As a user, I want content layered by importance so that I can scan a page and understand what matters without reading every word.

#### Acceptance Criteria

1. THE Web_App SHALL establish a four-level heading hierarchy per page — page title (`2xl`/`extrabold`), section heading (`xl`/`bold`), card heading (`base`/`semibold`), and label (`xs`/`semibold uppercase`) — using the Type_Scale tokens.
2. THE Mobile_App SHALL establish an equivalent four-level heading hierarchy — `title` (26 px/`800`), `h2` (18 px/`700`), `body` (15 px/`400`), `label` (12 px/`700` uppercase) — using the Type_Scale tokens in the `T` component.
3. THE Web_App SHALL ensure primary action buttons use the `primary` variant (brand-filled) and that no more than one primary button appears per card or form section.
4. THE Web_App SHALL ensure secondary content (subtitles, metadata, timestamps) uses `text-slate-500` or the `sub` semantic token at a type size at least one step smaller than the adjacent primary text.
5. THE Mobile_App SHALL ensure secondary content uses `c.sub` color at a font size at least one step below the adjacent primary text.
6. WHEN a page contains both a primary action and a secondary action, THE Web_App SHALL visually differentiate them using the `primary` versus `secondary` or `ghost` button variants, ensuring the primary action has higher visual weight.

---

### Requirement 4: Grids, Layouts & Spacing

**User Story:** As a user, I want consistent spacing and alignment throughout the app, so that the interface feels organised and professional rather than cramped or uneven.

#### Acceptance Criteria

1. THE Web_App SHALL use only Spacing_Scale values for all margin, padding, and gap properties — no arbitrary pixel values outside the scale.
2. THE Web_App SHALL apply a maximum content width of `max-w-6xl` (1152 px) centered in the viewport with `mx-auto` on the main layout wrapper.
3. THE Web_App SHALL use a 12-column CSS grid for dashboard and list pages on viewports ≥ 1024 px, collapsing to a single-column stacked layout on viewports < 640 px and a 2-column layout on 640–1023 px.
4. THE Mobile_App SHALL use `gap` and `padding` values drawn exclusively from the Spacing_Scale tokens — `4`, `8`, `12`, `16`, `20`, `24`, `32` dp — not arbitrary numbers.
5. THE Mobile_App SHALL apply a consistent horizontal screen padding of 16 dp on all Screen components.
6. THE Web_App SHALL ensure all card-to-card and section-to-section spacing uses `gap-4` (16 px) or `gap-5` (20 px) — no mix of `gap-3`, `gap-4`, and `gap-6` on sibling containers at the same nesting level.

---

### Requirement 5: Typography & Font Sizing

**User Story:** As a user, I want a clear, readable type hierarchy so that I can distinguish headings from body text from captions at a glance.

#### Acceptance Criteria

1. THE Web_App SHALL define the Type_Scale as Tailwind CSS theme tokens — `text-xs` through `text-display` — in the Token_Sheet and use only these tokens; raw `text-[14px]` arbitrary values SHALL be replaced.
2. THE Mobile_App SHALL reference only the named `SIZES` entries in the `T` component (`title`, `h2`, `body`, `bold`, `small`, `label`, `big`) — no inline `fontSize` values outside of `T`.
3. THE Web_App SHALL set body text `line-height` to `1.6` and heading `line-height` to `1.25` via the Type_Scale tokens.
4. THE Web_App SHALL set letter-spacing to `-0.01em` for display/h1 sizes and `0.05em` for `xs` label sizes; all other sizes SHALL use `0em` (normal).
5. THE Web_App SHALL use `font-weight: 400` for body, `600` for labels and subheadings, `700` for section headings, and `800` for page titles — not uniform bold across all levels.
6. THE Mobile_App SHALL apply a `lineHeight` of `size * 1.4` for body text and `size * 1.2` for heading text in the `T` component.
7. THE Web_App SHALL load the Inter typeface via a `<link rel="preconnect">` and `<link rel="stylesheet">` in `index.html`, or via a CSS `@font-face` import, ensuring the font is available before first paint.

---

### Requirement 6: Color Theory

**User Story:** As a developer, I want a principled color system so that every color used in the UI carries intentional meaning and meets accessibility standards.

#### Acceptance Criteria

1. THE Web_App SHALL use `color-brand-*` tokens exclusively for brand-colored UI — no raw hex values for brand color outside the Token_Sheet.
2. THE Web_App SHALL map Semantic_Colors: success → `emerald`, warning → `amber`, danger → `red`, info → `blue` — in both foreground and background tint variants.
3. THE Mobile_App SHALL use `c.good` / `c.goodBg`, `c.caution` / `c.cautionBg`, `c.danger` / `c.dangerBg` exclusively for semantic status coloring — no raw hex status colors inline.
4. WHEN rendering any text on a colored background, THE Web_App SHALL ensure the foreground/background contrast ratio meets WCAG_AA (≥ 4.5:1 for normal text, ≥ 3:1 for large text ≥ 18 px bold or 24 px regular).
5. WHEN rendering any text on a colored background, THE Mobile_App SHALL ensure the foreground/background contrast ratio meets WCAG_AA.
6. THE Web_App SHALL not use more than one brand hue family per page section; accent colors (teal, cyan) used in page hero banners SHALL be documented as one-off overrides in a `page-overrides.css` file, not inserted into the Token_Sheet.
7. THE Web_App SHALL use `slate-*` tokens for all neutral UI text, borders, and backgrounds — no raw gray hex values.

---

### Requirement 7: Dark Mode (Web)

**User Story:** As a web user, I want a dark mode that I can toggle and that persists across sessions, so that I can use the app comfortably in low-light environments without eye strain.

#### Acceptance Criteria

1. THE Web_App SHALL implement dark mode using the Tailwind CSS v4 `dark:` variant applied to the `<html>` element's `class` attribute — the class `dark` signals dark mode.
2. THE Web_App SHALL provide a theme toggle control in the Settings page and in the sidebar footer, switching between `light` and `dark` values.
3. WHEN the user has not set an explicit preference, THE Web_App SHALL default to `prefers-color-scheme` media query to select the initial Theme.
4. THE Web_App SHALL persist the user's theme preference in `localStorage` under the key `aq-theme` and restore it synchronously during the HTML document parse phase via an inline `<script>` in `index.html` to prevent flash of wrong theme.
5. WHEN dark mode is active, THE Web_App SHALL replace all `bg-white` and `bg-slate-*` backgrounds, `text-slate-*` foregrounds, and `border-slate-*` borders with their dark-mode token equivalents — no component SHALL hard-code `bg-white` without a `dark:` override.
6. WHEN dark mode is active, THE Web_App SHALL ensure chart colors (Recharts) remain legible — axis labels, tooltip text, and reference lines SHALL use dark-mode token colors.
7. THE Web_App SHALL apply a CSS `transition: background-color 200ms ease, color 200ms ease` on the `<html>` element so the theme switch animates smoothly rather than flashing.

---

### Requirement 8: Dark Mode (Mobile) Audit & Completion

**User Story:** As a mobile user, I want dark mode to cover every screen without missed light-colored patches, so that the app is comfortable to use at night.

#### Acceptance Criteria

1. THE Mobile_App SHALL audit every screen and component for hard-coded hex or named color values — any color not drawn from `useTheme().c` SHALL be replaced with the appropriate token.
2. THE Mobile_App SHALL ensure the `DARK` token set in `SettingsProvider.tsx` provides distinguishable values for `bg`, `card`, `border`, `text`, `sub`, `input`, and all semantic color pairs — no two dark-mode tokens SHALL share identical hex values when they represent distinct UI roles.
3. THE Mobile_App SHALL apply the `dark` or `sun` Theme immediately on app launch without a visible flash of the default light theme, using the synchronous `getJSON` initial state approach already in `SettingsProvider`.
4. THE Mobile_App SHALL ensure the Expo `StatusBar` style is `light` in dark/sun mode and `dark` in light mode, coordinated via the `dark` boolean from `useTheme()`.
5. WHEN the user changes the theme in Settings, THE Mobile_App SHALL apply the new theme within one render frame — no delayed or batched update.

---

### Requirement 9: Shadows & Elevation

**User Story:** As a user, I want UI elements to feel layered at appropriate depths, so that I understand which elements are above others without ambiguity.

#### Acceptance Criteria

1. THE Web_App SHALL define four named Shadow_Tokens in the Token_Sheet: `shadow-sm` (cards on page), `shadow-md` (hover lift), `shadow-lg` (dropdowns, popovers), `shadow-xl` (modals).
2. THE Web_App SHALL apply `shadow-sm` to all Card components and stat tiles at rest, `shadow-md` on hover, `shadow-lg` to any absolutely-positioned dropdown or popover, and `shadow-xl` to Modal overlays.
3. THE Mobile_App SHALL define four Elevation_Layer Shadow_Tokens in `src/tokens.ts` as React Native shadow props and apply them consistently: `base` (0 elevation), `raised` (cards), `floating` (action sheets, tooltips), `overlay` (modals).
4. WHEN dark mode is active on the Web_App, THE Web_App SHALL reduce shadow opacity by 50% (via `--shadow-color` token) since dark surfaces require subtler shadows than light surfaces.
5. THE Web_App SHALL not apply drop shadows to flat utility elements (badges, chips, inline code) — shadows are reserved for Elevation_Layer components only.

---

### Requirement 10: Icons & Buttons

**User Story:** As a user, I want icons and buttons to look and behave consistently across every screen so that I build reliable mental models for interacting with the app.

#### Acceptance Criteria

1. THE Web_App SHALL size icons at `h-4 w-4` (16 px) for inline text icons, `h-5 w-5` (20 px) for standalone action icons, and `h-6 w-6` (24 px) for feature/hero icons — no other sizes unless explicitly justified in a one-off override comment.
2. THE Mobile_App SHALL size icons at 16 dp for inline text icons, 20 dp for standalone action icons, and 24 dp for feature/hero icons, using the `Ionicons` `size` prop.
3. THE Web_App SHALL provide exactly four `Button` variants — `primary`, `secondary`, `ghost`, `danger` — with explicit Tailwind classes for all six States on each variant.
4. THE Mobile_App SHALL provide exactly four `Btn` variants — `primary`, `secondary`, `ghost`, `danger` — with explicit style values for all States (`disabled` via `opacity: 0.4`, `loading` via `ActivityIndicator`, `pressed` via `opacity: 0.82` + `scale: 0.98`).
5. WHEN a button renders an icon alongside a label, THE Web_App SHALL align the icon and label using `inline-flex items-center gap-2` and the icon SHALL be the same color as the label text.
6. WHEN a button renders an icon alongside a label, THE Mobile_App SHALL align the icon and label using `flexDirection: 'row', alignItems: 'center', gap: 8` and the icon SHALL match the label color.
7. THE Web_App SHALL ensure icon-only buttons (no visible text label) include an accessible `aria-label` attribute and a tooltip visible on hover showing the button's purpose.
8. WHEN a Button is in the `disabled` State, THE Web_App SHALL render `opacity-50 cursor-not-allowed` and prevent click events.
9. WHEN a Button is in the `loading` State, THE Web_App SHALL replace the button content with a spinner and prevent double submission.

---

### Requirement 11: Feedback & States

**User Story:** As a user, I want clear visual feedback for every action I take — success, error, loading, empty — so that I always know what the system is doing.

#### Acceptance Criteria

1. THE Web_App SHALL ensure every form field shows an inline error message below the input when validation fails, in `text-red-600` at `text-xs`, accompanied by a red border on the input.
2. THE Mobile_App SHALL ensure every `Field` component renders an error prop below the input in `c.danger` color when provided.
3. WHEN an async operation succeeds, THE Web_App SHALL display a Toast with a green check icon and a brief success message persisting for 4000 ms before auto-dismissing.
4. WHEN an async operation fails, THE Web_App SHALL display a Toast with a red warning icon and the error message, persisting for 6000 ms with a manual close option.
5. THE Web_App SHALL replace all full-page loading spinners on data-fetch operations with Skeleton_Loaders that match the shape and count of the expected content — card skeletons for card lists, row skeletons for tables.
6. THE Mobile_App SHALL replace full-screen `ActivityIndicator` loaders on data-fetch operations with Skeleton_Loaders using an animated shimmer effect.
7. WHEN a list or section has no data, THE Web_App SHALL render an Empty component with a relevant icon, a descriptive title, an explanatory body sentence, and a primary action button pointing to the next step.
8. WHEN a list or section has no data, THE Mobile_App SHALL render an `Empty` component with the same four elements: icon, title, body, action.
9. THE Web_App SHALL ensure disabled form fields are visually distinct from enabled fields — `opacity-50` on the wrapper or `bg-slate-50 cursor-not-allowed` on the input.

---

### Requirement 12: Micro-Interactions

**User Story:** As a user, I want subtle, purposeful animations that confirm my actions and make transitions feel smooth, so that the interface feels responsive and polished.

#### Acceptance Criteria

1. THE Web_App SHALL apply a `transition-all duration-150 ease-in-out` class to all Interactive_Elements so that hover and focus state changes animate rather than jump.
2. WHEN a Button is pressed (`:active` state), THE Web_App SHALL apply `scale-[0.97]` to give tactile press feedback.
3. WHEN a Button is pressed on the Mobile_App, THE Mobile_App SHALL apply `transform: [{ scale: 0.97 }]` with a 100 ms duration.
4. THE Web_App SHALL animate page-level route transitions using a 150 ms `opacity` fade-in on the `<main>` content area when navigating between routes.
5. THE Web_App SHALL animate Skeleton_Loaders with a `shimmer` keyframe animation — a left-to-right gradient sweep — cycling every 1500 ms.
6. THE Mobile_App SHALL animate Skeleton_Loaders using the `Animated` API with a 1200 ms looping opacity pulse between `0.4` and `1.0`.
7. THE Web_App SHALL animate accordion and expand/collapse sections with a CSS `max-height` transition (200 ms ease) rather than abrupt show/hide toggling.
8. WHEN a stat tile first renders or its value changes, THE Web_App SHALL animate the numeric value counting up from 0 to the final value over 600 ms using a `requestAnimationFrame` loop.
9. THE Mobile_App SHALL apply `useNativeDriver: true` to all Animated transitions that only affect `opacity` or `transform` to maintain 60 fps performance.

---

### Requirement 13: Overlays

**User Story:** As a user, I want modals, bottom sheets, and dropdowns to feel layered correctly above the content they interrupt, with clear visual separation and intuitive dismiss behaviour.

#### Acceptance Criteria

1. THE Web_App SHALL render Modal overlays with a Backdrop of `bg-slate-900/50` and a `backdrop-blur-sm` filter, positioned `fixed inset-0 z-50`.
2. THE Mobile_App SHALL render Bottom_Sheet components with a Backdrop of `rgba(0,0,0,0.45)` covering the full screen, dismissible by tapping outside the sheet.
3. THE Web_App SHALL animate Modal entry with a `scale-95 opacity-0` → `scale-100 opacity-100` transition over 150 ms and Modal exit with the reverse.
4. THE Mobile_App SHALL animate Bottom_Sheet entry with a slide-up (`translateY`) from `100%` to `0%` over 250 ms and Bottom_Sheet exit with the reverse, using `Animated.spring` or `Animated.timing`.
5. THE Mobile_App SHALL include a drag handle (36 × 4 dp, `border-radius: 2`, `c.border` color) at the top-center of every Bottom_Sheet.
6. THE Web_App SHALL ensure dropdown and popover menus use `z-index` from the `floating` Elevation_Layer token (z-30) and render above all card content but below Modal overlays (z-50).
7. THE Web_App SHALL trap keyboard focus inside a Modal while it is open and restore focus to the triggering element when the Modal closes.
8. WHEN the user presses the Escape key while a Modal is open, THE Web_App SHALL close the Modal.
9. THE Mobile_App SHALL dismiss a Bottom_Sheet when the user taps the Backdrop, pressing the hardware back button (Android), or tapping the close button within the sheet.

# Theme System

This document explains the updated theme architecture, display modes, and integration components in the site.

## Architecture

- Display modes: `light` and `dark`.
- AMOLED: an enhancement of `dark` mode (pure black backgrounds) toggled on top of dark — not a separate mode.
- Themes: color schemes and optional design tokens that apply across modes.
- Modes are independent from themes; themes define colors and tokens for light/dark.

## File Structure

```
docs/.vitepress/theme/themes/
├── types.ts             // Type definitions
├── themeHandler.ts      // Theme handler logic & DOM/CSS application
├── index.ts             // Exports
└── configs/
    ├── index.ts         // Theme registry (default + named themes)
    └── catppuccin.ts    // Example theme (default)
```

## Core Types

- `DisplayMode`: `'light' | 'dark'`.
- `Theme`: `{ displayName, preview?, modes: { light, dark }, fonts?: { body? } }`.
- `ModeColors`:
  - `brand`: brand colors (`1`, `2`, `3`, `soft`).
  - `bg`, `bgAlt`, `bgElv`.
  - `text?`: optional (`1`, `2`, `3`). If omitted, VitePress defaults are used.
  - `button`: `brand` and `alt` sub-objects with `bg`, `border`, `text`, `hover*`, `active*`.
  - `customBlock`: `info`, `tip`, `warning`, `danger` with `bg`, `border`, `text`, `textDeep`.
  - `selection`: `{ bg }`.
  - `home?`: optional hero styles.

## Handler Behavior (`themeHandler.ts`)

- Persists `theme` (`vitepress-theme-name`) and `mode` (`vitepress-display-mode`).
- Applies HTML classes: always the current mode; adds `dark` for compatibility; adds `amoled` when dark + AMOLED enabled.
- AMOLED handling: overrides dark backgrounds to pure black while retaining other dark tokens.
- Brand colors:
  - Theme brand colors are set as inline CSS variables.
- Text colors:
  - Applied only if defined in the theme; otherwise defaults are used.

## UI Components

- `ThemeDropdown.vue`: replaces the appearance toggle.
  - Options: Light, Dark, AMOLED (as dark variant).
  - Stores/reads mode and AMOLED-enabled state.
  - Aliased via `docs/.vitepress/config.mts` to override `VPSwitchAppearance.vue`.
- `ColorPicker.vue`:
  - Renders selectable theme swatches (generated color themes and preset themes).
  - Calls `setTheme(themeName)` on click, updating the active theme in the central registry.

## Theme Registry (`configs/index.ts`)

- Example:
```ts
import { catppuccinTheme } from './catppuccin'

export const themeRegistry = {
  default: catppuccinTheme,
  catppuccin: catppuccinTheme
}
```

## Creating a Theme (`configs/<name>.ts`)

- Export a `Theme` object with:
  - `displayName`, optional `preview` (image URL/data).
  - `modes.light` and `modes.dark` objects.
  - Optional `fonts.body` (e.g. for monospace themes like Monolith).
- Register it in `configs/index.ts`.
- If you omit `text` in a mode, VitePress default text colors will be used.

## CSS Variables

- Brand: `--vp-c-brand-1`, `--vp-c-brand-2`, `--vp-c-brand-3`, `--vp-c-brand-soft`.
- Background: `--vp-c-bg`, `--vp-c-bg-alt`, `--vp-c-bg-elv`.
- Text: `--vp-c-text-1`, `--vp-c-text-2`, `--vp-c-text-3`.
- Buttons: `--vp-button-brand-*`, `--vp-button-alt-*`.
- Custom blocks: `--vp-custom-block-{type}-*`.
- Selection: `--vp-c-selection-bg`.
- Home hero: `--vp-home-hero-*`.

## Migration Notes

- AMOLED is no longer a separate mode; it’s a dark enhancement (pure black backgrounds) toggled in the dropdown.
- The default `VPSwitchAppearance` toggle is replaced by `ThemeDropdown.vue` via alias in `config.mts`. The dropdown drives the radial light/dark reveal through `themes/themeTransition.ts`.

## Custom theme (no code)

Alongside the presets, a visitor can build their own theme without writing any
CSS, and can optionally layer hand-written CSS on top.

```
docs/.vitepress/theme/themes/
├── colorMath.ts        // WCAG maths: parse, contrast, hue-preserving fixes
├── contrastAudit.ts    // Measures a theme in both modes before it can apply
├── themeBuilder.ts     // Recipe (accent + surface + font) -> full Theme
├── cssSanitizer.ts     // Parses and filters user CSS
└── customTheme.ts      // Storage, the <style> element, and the apply gate
```

The UI lives in `components/CustomThemePanel.vue`, mounted under the presets in
`AppearancePanel.vue`. The recipe and stylesheet are stored in
`vitepress-theme-spec` and `vitepress-theme-css`; the head bootstrap in
`config.mts` replays both before paint, so a reload does not flash the default
theme.

### Contrast is a gate, not advice

`commitCustomTheme` is the only path that writes a custom theme. It builds the
`Theme` from the recipe, runs `auditTheme` on that exact object in both modes,
sanitizes the CSS, and refuses to persist anything when a check fails. The Apply
button is disabled from the same reports, so the gate cannot drift from what the
panel shows.

What is measured, per mode:

| Check | Bar | Severity when short |
| --- | --- | --- |
| Primary and secondary text on page/alt/elevated backgrounds | 4.5:1 | fail (blocks) |
| Link and accent text (`--vp-c-brand-1`, `-2`) on all three surfaces | 4.5:1 | fail (blocks) |
| Button label in base, hover and pressed states | 4.5:1 | fail (blocks) |
| Callout text and `text-deep` title | 4.5:1 | fail (blocks) |
| Selected text on the selection fill | 4.5:1 | fail (blocks) |
| Faint text (`--vp-c-text-3`) | 4.5:1 | warn (metadata only) |
| Callout borders, button fill against the page | 3:1 | warn (not text) |

`--vp-c-brand-1` is held to the *text* threshold because this site renders links,
active nav items and page headings with it, not just as decoration.

The builder never relies on a picked colour being legible: every text role is
pushed through `meetContrast`, which binary-searches lightness (hue and
saturation untouched) for the smallest change that clears the bar. Translucent
elevated backgrounds are flattened onto the page first, and a theme that omits
`text` is measured against VitePress's own defaults rather than assumed.

### User CSS

`sanitizeCustomCss` parses the stylesheet rather than pattern-matching it, so
nested `@media`, `@supports` and `@keyframes` survive. It drops:

- `url()`, `image-set()`, `paint()`, `expression()`, `progid:`, protocol
  handlers, encoded escapes, and `@import`/`@charset`/`@namespace`.
- Selectors that restyle the document or the chrome: `html`, `body`, `:root`,
  `*`, `#app`, `.VPNav`, and the appearance/feedback components. Without this a
  theme could hide the very controls that turn it off.
- Properties that can hide or move UI: `position`, `z-index`, `display`,
  `visibility`, `opacity`, `pointer-events`, `overflow`, `clip-path` and friends.
  Inside `@keyframes`, `opacity`/`transform`/`visibility` are allowed again,
  since there they are an effect rather than a way to hide the page.

Structural problems (unbalanced braces, a declaration with no selector, an
oversized sheet, a banned at-rule) are returned as `errors` and block the write
entirely, because half a stylesheet is worse than none. Individual drops are
returned as `warnings` so the panel can list them.

Colours typed into the CSS box are not contrast-measured: the audit reads the
theme variables, and a hand-written `color:` is invisible to it. The panel says
so rather than implying the whole theme was checked.

## Tests

`tests/theme-color-math.test.mjs` covers the WCAG maths directly, including the
published `#767676`-on-white boundary, hue preservation through `meetContrast`,
alpha parsing for every syntax the configs use (`rgba()`, `hsl()`, the modern
space/slash forms, `color(srgb ...)`, 8-digit hex), and the honest-failure path
when no lightness can reach the threshold.

## Troubleshooting

- Theme not applying: ensure it’s added to `themeRegistry` and named correctly.
- AMOLED not pure black: confirm dark mode is active and AMOLED toggle is enabled; handler overrides backgrounds when enabled.


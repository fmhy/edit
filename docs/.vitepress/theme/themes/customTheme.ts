/**
 *  Copyright (c) 2026 FMHY. Apache License 2.0.
 *
 *  Bridges a hand-built theme to the existing ThemeHandler. Three jobs:
 *   1. Persist the small recipe (accent, surface, font) and rebuild the full
 *      Theme from it, rather than storing the whole colour stack.
 *   2. Persist user CSS only after it has been sanitized, and keep it in a
 *      single <style> element so it can be replaced or removed cleanly.
 *   3. Mirror both into the keys the head bootstrap script replays, so a
 *      reload shows the custom theme before hydration instead of flashing the
 *      default one.
 *
 *  Nothing here applies a theme that fails the contrast audit: `commit` returns
 *  the report and refuses when `pass` is false, so the gate lives in one place
 *  the UI cannot accidentally bypass.
 */

import type { AuditReport } from './contrastAudit'
import type { ThemeSpec } from './themeBuilder'
import type { Theme, ThemeRegistry } from './types'
import { auditTheme } from './contrastAudit'
import { sanitizeCustomCss } from './cssSanitizer'
import { buildThemeFromSpec, isThemeSpec } from './themeBuilder'

export const CUSTOM_THEME_NAME = 'custom'
export const STORAGE_KEY_SPEC = 'vitepress-theme-spec'
export const STORAGE_KEY_CSS = 'vitepress-theme-css'
export const CUSTOM_STYLE_ID = 'fmhy-custom-css'

const readLocal = (key: string): string | null => {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

const writeLocal = (key: string, value: string | null) => {
  if (typeof window === 'undefined') return
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, value)
  } catch {
    // Quota or private mode: the theme still works for this page view.
  }
}

/** Parses the stored recipe, falling back to null when it is absent or stale. */
export function loadThemeSpec(): ThemeSpec | null {
  const raw = readLocal(STORAGE_KEY_SPEC)
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    return isThemeSpec(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function saveThemeSpec(spec: ThemeSpec | null) {
  writeLocal(STORAGE_KEY_SPEC, spec === null ? null : JSON.stringify(spec))
}

/**
 * The theme the registry serves for `custom`. Rebuilt from the stored recipe on
 * every read, so it can never drift out of sync with what the panel shows.
 */
export function resolveCustomTheme(fallback: ThemeSpec): Theme | null {
  const spec = loadThemeSpec() ?? fallback
  return buildThemeFromSpec(spec)
}

/** Registers the custom slot so `resolveThemeName('custom')` succeeds. */
export function withCustomTheme(
  registry: ThemeRegistry,
  fallback: ThemeSpec
): ThemeRegistry {
  const theme = resolveCustomTheme(fallback)
  if (!theme) return registry
  return { ...registry, [CUSTOM_THEME_NAME]: theme }
}

/** Reads the stored stylesheet, or empty when nothing is saved. */
export function loadCustomCss(): string {
  return readLocal(STORAGE_KEY_CSS) ?? ''
}

/**
 * Replaces the single custom <style> element. Passing an empty string removes
 * it, which is how a theme is turned off without a reload.
 */
export function applyCustomCss(css: string): void {
  if (typeof document === 'undefined') return
  const existing = document.getElementById(CUSTOM_STYLE_ID)
  if (!css.trim()) {
    existing?.remove()
    return
  }
  if (existing && existing.tagName === 'STYLE') {
    existing.textContent = css
    return
  }
  existing?.remove()
  const element = document.createElement('style')
  element.id = CUSTOM_STYLE_ID
  element.setAttribute('data-fmhy-custom', '')
  element.textContent = css
  document.head.append(element)
}

export function saveCustomCss(css: string): void {
  writeLocal(STORAGE_KEY_CSS, css.trim() ? css : null)
}

export const COMMIT_BLOCKED_MESSAGE =
  'This combination fails the contrast check, so it cannot be applied yet.'

export interface CommitResult {
  audit: AuditReport[]
  /** The sanitized stylesheet that was written (empty when there is none). */
  css: string
  /** Set when the CSS is structurally unsound; nothing was written. */
  errors: string[]
  /** The theme the user will see, built from the same recipe audited here. */
  theme: Theme
  /** False when the audit or the CSS blocked the write. */
  applied: boolean
  warnings: string[]
}

/**
 * The single place a custom theme becomes real. Builds the theme from the
 * recipe, measures both modes, sanitizes the CSS, and only writes when nothing
 * failed. Because the audit runs on the exact object the handler will apply,
 * the gate cannot disagree with the result, and the UI has no way to skip it.
 */
export function commitCustomTheme(input: {
  css?: string
  spec: ThemeSpec
}): CommitResult {
  const theme = buildThemeFromSpec(input.spec)
  const audit = [auditTheme(theme, 'light'), auditTheme(theme, 'dark')]
  const sanitized = sanitizeCustomCss(input.css ?? '')
  const blocked = audit.filter((report) => !report.pass)

  if (blocked.length || sanitized.errors.length) {
    return {
      applied: false,
      audit,
      css: '',
      errors: blocked.length ? [COMMIT_BLOCKED_MESSAGE] : sanitized.errors,
      theme,
      warnings: sanitized.warnings
    }
  }

  saveThemeSpec(input.spec)
  saveCustomCss(sanitized.css)
  applyCustomCss(sanitized.css)

  return {
    applied: true,
    audit,
    css: sanitized.css,
    errors: [],
    theme,
    warnings: sanitized.warnings
  }
}

/** Removes the custom theme and its stylesheet entirely. */
export function clearCustomTheme(): void {
  saveThemeSpec(null)
  saveCustomCss('')
  applyCustomCss('')
}

/**
 *  Copyright (c) 2026 FMHY. Apache License 2.0.
 *
 *  Measures the WCAG 2.1 contrast of a theme before it can be applied.
 *
 *  Two details of this site drive the rules:
 *   - Links, active nav and accent text use `--vp-c-brand-1` *as a text
 *     colour*, so the brand colour has to clear the text threshold, not the
 *     looser non-text one.
 *   - Several themes ship a translucent elevated background (`#1a1a1acc`) and
 *     some omit `text` entirely, falling back to VitePress's own defaults. Both
 *     are resolved here so the measurement matches what a visitor actually sees.
 *
 *  Severity:
 *   - fail: primary or secondary text, a link, a button label, or callout text
 *     below WCAG AA 4.5:1. Blocks Apply.
 *   - warn: tertiary text below AA but at least 3:1, or a non-text edge
 *     (border, divider, button fill against the page) below 3:1. Advisory.
 *   - unknown: a value this module cannot resolve (a gradient, `color-mix()`,
 *     an unrecognised keyword). Reported rather than guessed, so a theme is
 *     never passed or failed on a made-up number.
 *   - pass: measured and clear.
 */

import type { Rgb } from './colorMath'
import type { DisplayMode, ModeColors, Theme } from './types'
import { composite, contrastRatio, parseColor } from './colorMath'

export type AuditSeverity = 'fail' | 'pass' | 'unknown' | 'warn'

export interface AuditCheck {
  /** The resolved colour actually measured, as a hex string. */
  background: string
  /** What is measured, e.g. "Body text on page background". */
  label: string
  /** The CSS variable pair, for anyone who wants to override it by hand. */
  pair: string
  foreground: string
  /** Rounded ratio, or null when either side is unresolvable. */
  ratio: number | null
  severity: AuditSeverity
  /** The ratio the check has to clear. */
  threshold: number
}

export interface AuditReport {
  checks: AuditCheck[]
  fails: AuditCheck[]
  /** True when nothing measured fell below AA. This gates the Apply button. */
  mode: DisplayMode
  pass: boolean
  unknowns: AuditCheck[]
  warns: AuditCheck[]
  /** Lowest ratio among the failing checks, or null when there are none. */
  worst: number | null
}

/** VitePress's own text colours, used when a theme omits `text`. */
const DEFAULT_TEXT: Record<DisplayMode, [string, string, string]> = {
  dark: ['#dfdfd6', '#98989f', '#6a6a71'],
  light: ['#3c3c43', '#67676c', '#929295']
}

/** VitePress's own background stack, used when a theme omits one. */
const DEFAULT_BG: Record<DisplayMode, [string, string, string]> = {
  dark: ['#1b1b1f', '#161618', '#1b1b1f'],
  light: ['#ffffff', '#f6f6f7', '#ffffff']
}

const AA_TEXT = 4.5
const AA_NON_TEXT = 3

interface Slot {
  raw: string
  rgb: Rgb | null
}

const slot = (raw?: string | null): Slot => ({
  raw: (raw ?? '').trim(),
  rgb: parseColor(raw)
})

/**
 * Flattens a translucent surface onto the page background behind it, which is
 * what an elevated panel actually renders as. An unresolvable layer stays
 * unresolvable rather than being approximated.
 */
function flatten(surface: Slot, base: Slot): Slot {
  if (!surface.rgb) return surface
  if (surface.rgb.a >= 1) return surface
  if (!base.rgb) return { raw: surface.raw, rgb: null }
  return { raw: surface.raw, rgb: composite(surface.rgb, base.rgb) }
}

interface MeasureOptions {
  background: Slot
  foreground: Slot
  label: string
  pair: string
  /**
   * How to grade a shortfall. Only `text` can block Apply: it is real copy a
   * visitor has to read. `tertiary` is small metadata and `decorative` is a
   * border or fill, so both are reported but never gate the theme.
   */
  strict: 'decorative' | 'tertiary' | 'text'
  threshold: number
}

function measure({
  background,
  foreground,
  label,
  pair,
  strict,
  threshold
}: MeasureOptions): AuditCheck {
  const record = (
    ratio: number | null,
    severity: AuditSeverity,
    fg = foreground.raw || '(unset)',
    bg = background.raw || '(unset)'
  ): AuditCheck => ({
    background: bg,
    label,
    pair,
    ratio,
    severity,
    threshold,
    foreground: fg
  })

  if (!foreground.rgb || !background.rgb) return record(null, 'unknown')

  const ratio = contrastRatio(foreground.rgb, background.rgb)
  if (ratio === null) return record(null, 'unknown')

  if (ratio >= threshold) return record(ratio, 'pass')
  if (strict === 'text') return record(ratio, 'fail')
  return record(ratio, 'warn')
}

export function auditTheme(theme: Theme, mode: DisplayMode): AuditReport {
  const colors: Partial<ModeColors> = theme.modes?.[mode] ?? {}
  const textDefaults = DEFAULT_TEXT[mode]
  const bgDefaults = DEFAULT_BG[mode]

  const bg = slot(colors.bg || bgDefaults[0])
  const bgAlt = slot(colors.bgAlt || bgDefaults[1])
  const bgElv = flatten(
    slot(colors.bgElv || bgDefaults[2]),
    slot(colors.bg || bgDefaults[0])
  )

  const text1 = slot(colors.text?.[1] || textDefaults[0])
  const text2 = slot(colors.text?.[2] || textDefaults[1])
  const text3 = slot(colors.text?.[3] || textDefaults[2])
  const brand1 = slot(colors.brand?.[1])

  const button = colors.button ?? { alt: {} as never, brand: {} as never }
  const blocks = colors.customBlock ?? {}

  const checks: AuditCheck[] = []
  const add = (options: MeasureOptions) => checks.push(measure(options))

  // Text on every surface a paragraph can land on.
  const surfaces: Array<[string, Slot]> = [
    ['page background', bg],
    ['sidebar background', bgAlt],
    ['card background', bgElv]
  ]
  for (const [surface, target] of surfaces) {
    add({
      background: target,
      foreground: text1,
      label: `Body text on ${surface}`,
      pair: '--vp-c-text-1 / --vp-c-bg',
      strict: 'text',
      threshold: AA_TEXT
    })
    add({
      background: target,
      foreground: text2,
      label: `Muted text on ${surface}`,
      pair: '--vp-c-text-2 / --vp-c-bg',
      strict: 'text',
      threshold: AA_TEXT
    })
  }
  add({
    background: bg,
    foreground: text3,
    label: 'Faint text on page background',
    pair: '--vp-c-text-3 / --vp-c-bg',
    strict: 'tertiary',
    threshold: AA_TEXT
  })

  // The brand colour is used as link text here, so it is held to the text bar.
  for (const [surface, target] of surfaces) {
    add({
      background: target,
      foreground: brand1,
      label: `Link text on ${surface}`,
      pair: '--vp-c-brand-1 / --vp-c-bg',
      strict: 'text',
      threshold: AA_TEXT
    })
  }

  // Buttons: the label must read on its own fill, in every state.
  const buttonStates: Array<[string, Slot, Slot]> = [
    [
      'primary button',
      slot(button.brand?.text),
      flatten(slot(button.brand?.bg), bg)
    ],
    [
      'primary button on hover',
      slot(button.brand?.hoverText),
      flatten(slot(button.brand?.hoverBg), bg)
    ],
    [
      'primary button when pressed',
      slot(button.brand?.activeText),
      flatten(slot(button.brand?.activeBg), bg)
    ],
    [
      'secondary button',
      slot(button.alt?.text),
      flatten(slot(button.alt?.bg), bg)
    ],
    [
      'secondary button on hover',
      slot(button.alt?.hoverText),
      flatten(slot(button.alt?.hoverBg), bg)
    ]
  ]
  for (const [label, fg, fill] of buttonStates) {
    add({
      background: fill,
      foreground: fg,
      label: `Text on ${label}`,
      pair: '--vp-button-*-text / --vp-button-*-bg',
      strict: 'text',
      threshold: AA_TEXT
    })
  }
  add({
    background: bg,
    foreground: flatten(slot(button.brand?.bg), bg),
    label: 'Primary button fill against page background',
    pair: '--vp-button-brand-bg / --vp-c-bg',
    strict: 'non-text',
    threshold: AA_NON_TEXT
  })

  // Callout blocks.
  for (const kind of ['danger', 'info', 'tip', 'warning'] as const) {
    const block = blocks[kind] ?? {
      bg: '',
      border: '',
      text: '',
      textDeep: ''
    }
    const blockBg = flatten(slot(block.bg), bg)
    add({
      background: blockBg,
      foreground: slot(block.text),
      label: `${kind} callout text`,
      pair: `--vp-custom-block-${kind}-text / --vp-custom-block-${kind}-bg`,
      strict: 'text',
      threshold: AA_TEXT
    })
    add({
      background: blockBg,
      foreground: slot(block.textDeep),
      label: `${kind} callout title`,
      pair: `--vp-custom-block-${kind}-text-deep / --vp-custom-block-${kind}-bg`,
      strict: 'text',
      threshold: AA_TEXT
    })
    add({
      background: blockBg,
      foreground: flatten(slot(block.border), blockBg),
      label: `${kind} callout border`,
      pair: `--vp-custom-block-${kind}-border / --vp-custom-block-${kind}-bg`,
      strict: 'decorative',
      threshold: AA_NON_TEXT
    })
  }

  // Selected text keeps its colour and sits on the selection fill.
  add({
    background: flatten(slot(colors.selection?.bg), bg),
    foreground: text1,
    label: 'Selected text on selection fill',
    pair: '--vp-c-text-1 / --vp-c-selection-bg',
    strict: 'text',
    threshold: AA_TEXT
  })

  const fails = checks.filter((check) => check.severity === 'fail')
  const warns = checks.filter((check) => check.severity === 'warn')
  const unknowns = checks.filter((check) => check.severity === 'unknown')
  const ratios = fails.map((check) => check.ratio ?? 0)

  return {
    checks,
    fails,
    mode,
    pass: fails.length === 0,
    unknowns,
    warns,
    worst: ratios.length ? Math.min(...ratios) : null
  }
}

export function auditBothModes(theme: Theme): AuditReport[] {
  return (['light', 'dark'] as DisplayMode[]).map((mode) =>
    auditTheme(theme, mode)
  )
}

/** Compact one-line summary for the panel header. */
export function summarize(report: AuditReport): string {
  if (report.fails.length) {
    const worst = report.worst ?? 0
    return `${report.fails.length} contrast issue${
      report.fails.length === 1 ? '' : 's'
    }, lowest ${worst.toFixed(2)}:1`
  }
  if (report.warns.length) {
    return `Text passes AA, ${report.warns.length} minor note${
      report.warns.length === 1 ? '' : 's'
    }`
  }
  if (report.unknowns.length) {
    return `${report.unknowns.length} value${
      report.unknowns.length === 1 ? '' : 's'
    } could not be measured`
  }
  return 'Passes WCAG AA'
}

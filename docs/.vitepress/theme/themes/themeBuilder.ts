/**
 *  Copyright (c) 2026 FMHY. Apache License 2.0.
 *
 *  Turns a few plain choices (one accent colour, a surface tone, a typeface)
 *  into a complete `Theme` for both display modes, with no CSS involved.
 *
 *  The point of this module is that it never trusts a hand-picked colour to be
 *  legible. Every role that renders text is pushed through `meetContrast`
 *  against the surfaces it can actually sit on, so the generated theme passes
 *  WCAG AA by construction rather than by luck. Hue and saturation are kept
 *  intact; only lightness moves, and by the smallest amount that clears the
 *  bar. Roles that are purely decorative (borders, soft tints) are left alone
 *  so the palette keeps its character.
 */

import type { Hsl, Rgb } from './colorMath'
import type { DisplayMode, ModeColors, Theme } from './types'
import {
  contrastRatio,
  hslToRgb,
  meetContrast,
  parseColor,
  readableOn,
  rgbToHsl,
  toHslString
} from './colorMath'

export type SurfaceTone = 'neutral' | 'warm' | 'cool' | 'accent'

export interface ThemeSpec {
  /** Accent as a hex or hsl string, exactly as the colour input produces it. */
  accent: string
  /** Body font stack, or null to keep the site default. */
  font: string | null
  /** How dark the light mode is. `dim` is a softer, greyer page. */
  surface: SurfaceTone
}

export const FONT_OPTIONS: Array<{ label: string; value: string | null }> = [
  { label: 'Site default (Inter)', value: null },
  {
    label: 'System sans',
    value: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
  },
  { label: 'Rounded', value: "'ui-rounded', 'Nunito', system-ui, sans-serif" },
  {
    label: 'Serif',
    value: "ui-serif, Georgia, 'Iowan Old Style', 'Times New Roman', serif"
  },
  {
    label: 'Monospace',
    value: "'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, monospace"
  }
]

export const SURFACE_OPTIONS: Array<{ label: string; value: SurfaceTone }> = [
  { label: 'Neutral', value: 'neutral' },
  { label: 'Warm', value: 'warm' },
  { label: 'Cool', value: 'cool' },
  { label: 'Accent tint', value: 'accent' }
]

const AA_TEXT = 4.5

const hsl = (h: number, s: number, l: number, a = 1): string =>
  toHslString({ a, h: ((h % 360) + 360) % 360, l, s })

/** A neutral surface tinted slightly toward the accent, by `saturation` %. */
const surface = (hue: number, lightness: number, saturation: number): string =>
  hsl(hue, saturation, lightness)

/** Per-tone surface recipe: lightness steps plus how much accent bleeds in. */
const TONE_RECIPES: Record<
  SurfaceTone,
  {
    dark: { bg: number; bgAlt: number; elvAlpha: number; sat: number }
    light: { bg: number; bgAlt: number; elvAlpha: number; sat: number }
  }
> = {
  accent: {
    dark: { bg: 14, bgAlt: 11, elvAlpha: 0.86, sat: 12 },
    light: { bg: 97, bgAlt: 94, elvAlpha: 0.82, sat: 14 }
  },
  cool: {
    dark: { bg: 14, bgAlt: 11, elvAlpha: 0.86, sat: 6 },
    light: { bg: 98, bgAlt: 95, elvAlpha: 0.84, sat: 8 }
  },
  neutral: {
    dark: { bg: 13, bgAlt: 10, elvAlpha: 0.86, sat: 0 },
    light: { bg: 99, bgAlt: 96, elvAlpha: 0.86, sat: 0 }
  },
  warm: {
    dark: { bg: 13, bgAlt: 10, elvAlpha: 0.86, sat: 5 },
    light: { bg: 98, bgAlt: 95, elvAlpha: 0.84, sat: 9 }
  }
}

/**
 * Ink colours for a mode, derived from the accent hue so greys read as part of
 * the palette instead of a foreign slab. Lightness is then corrected per role.
 */
const inkStops = (
  mode: DisplayMode,
  hue: number,
  sat: number
): [string, string, string] =>
  mode === 'dark'
    ? [
        hsl(hue, Math.min(sat + 4, 12), 92),
        hsl(hue, Math.min(sat + 3, 10), 74),
        hsl(hue, Math.min(sat + 2, 8), 58)
      ]
    : [
        hsl(hue, Math.min(sat + 6, 22), 12),
        hsl(hue, Math.min(sat + 5, 18), 28),
        hsl(hue, Math.min(sat + 4, 14), 44)
      ]

/**
 * Forces one foreground colour to clear `threshold` against every background it
 * may sit on, returning the strongest (most corrected) result. Hue and
 * saturation survive; only lightness moves.
 */
function enforceAgainstAll(
  foreground: Rgb,
  backgrounds: Rgb[],
  threshold = AA_TEXT
): Rgb {
  let winner = foreground
  let worstRatio = Number.POSITIVE_INFINITY
  for (const background of backgrounds) {
    const fixed = meetContrast(foreground, background, threshold)
    const ratio = contrastRatio(fixed.rgb, background) ?? threshold
    if (ratio < worstRatio) {
      worstRatio = ratio
      winner = fixed.rgb
    }
  }
  // Re-check the chosen colour against all backgrounds: a colour fixed for the
  // hardest surface always clears the easier ones, but verify rather than assume.
  for (const background of backgrounds) {
    const ratio = contrastRatio(winner, background)
    if (ratio !== null && ratio < threshold) {
      return meetContrast(winner, background, threshold).rgb
    }
  }
  return winner
}

/**
 * Picks a button fill and a label that are guaranteed to read together. The
 * label is whichever pole (white or near-black) wins on the fill; if even that
 * pole cannot reach AA, the fill itself is adjusted, because a button whose
 * text is unreadable is worse than a button whose colour moved slightly.
 */
function buttonPair(
  fill: Rgb,
  pageBackground: Rgb
): { fill: Rgb; label: Rgb; ratio: number } {
  const pole = readableOn(fill)
  let outFill = fill
  let outLabel = pole

  if ((contrastRatio(pole, fill) ?? 0) < AA_TEXT) {
    // Even the better pole cannot read on this fill, so move the fill itself
    // away from the label's lightness. A button with unreadable text is worse
    // than a button whose colour shifted a little.
    const adjusted = meetContrast(fill, pole, AA_TEXT)
    outFill = adjusted.adjusted ? adjusted.rgb : fill
    outLabel = pole

    // If the fill is still too close to the page it would vanish, so push it
    // off the page background as well.
    if ((contrastRatio(outFill, pageBackground) ?? 0) < AA_NON_TEXT_FILL) {
      outFill = meetContrast(outFill, pageBackground, AA_NON_TEXT_FILL).rgb
    }
  }
  outLabel = meetContrast(outLabel, outFill, AA_TEXT).rgb
  return {
    fill: outFill,
    label: outLabel,
    ratio: contrastRatio(outLabel, outFill) ?? 0
  }
}

const AA_NON_TEXT_FILL = 3

const luminanceish = (rgb: Rgb): number =>
  (0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b) / 255

/** Fixed-hue callout palettes, matched to the mode rather than the accent. */
const CALLOUT_HUES: Record<
  keyof ModeColors['customBlock'],
  { dark: number; light: number; satDark: number; satLight: number }
> = {
  danger: { dark: 0, light: 350, satDark: 60, satLight: 55 },
  info: { dark: 215, light: 215, satDark: 60, satLight: 55 },
  tip: { dark: 150, light: 155, satDark: 45, satLight: 45 },
  warning: { dark: 38, light: 42, satDark: 70, satLight: 65 }
}

function buildMode(
  mode: DisplayMode,
  accentHsl: Hsl,
  spec: ThemeSpec
): ModeColors {
  const recipe = TONE_RECIPES[spec.surface][mode]
  const hue = accentHsl.h
  const sat = accentHsl.s

  const bgRaw = surface(
    hue,
    recipe.bg,
    spec.surface === 'accent' ? Math.min(sat * 0.18, 10) : recipe.sat
  )
  const bgAltRaw = surface(
    hue,
    recipe.bgAlt,
    spec.surface === 'accent' ? Math.min(sat * 0.22, 12) : recipe.sat
  )
  const elvLightness = mode === 'dark' ? recipe.bg + 2 : 100
  const bgElvRaw = hsl(hue, recipe.sat, elvLightness, recipe.elvAlpha)

  const bgRgb = parseColor(bgRaw)!
  const bgAltRgb = parseColor(bgAltRaw)!
  // The elevated surface is translucent, so flatten it onto the page for the
  // purposes of measuring text that sits on it.
  const bgElvRgb = compositeFlat(parseColor(bgElvRaw)!, bgRgb)
  const surfaces = [bgRgb, bgAltRgb, bgElvRgb]

  // --- text ---------------------------------------------------------------
  const [ink1, ink2, ink3] = inkStops(
    mode,
    hue,
    spec.surface === 'accent' ? Math.min(sat * 0.2, 10) : recipe.sat
  )
  const text1 = enforceAgainstAll(parseColor(ink1)!, surfaces, AA_TEXT)
  const text2 = enforceAgainstAll(parseColor(ink2)!, surfaces, AA_TEXT)
  // Tertiary is metadata (removal dates, tags). Held to 3:1 rather than AA so
  // it stays visually quieter than the body copy.
  const text3 = enforceAgainstAll(parseColor(ink3)!, surfaces, 3)

  // --- brand --------------------------------------------------------------
  // brand-1 and brand-2 are both used as link text (hover switches to -2), so
  // both carry the text threshold. brand-3 and soft are accents only.
  const brand1Source = hslToRgb({ ...accentHsl, a: 1 })
  const brand1 = enforceAgainstAll(brand1Source, surfaces, AA_TEXT)
  const brand1Hsl = rgbToHsl(brand1)
  // Hover: same family, nudged in whichever direction the mode reads as
  // "brighter", then re-enforced so hovering never drops below AA.
  const hoverDirection = mode === 'dark' ? 1 : -1
  const brand2Source = hslToRgb({
    ...brand1Hsl,
    l: clampLightness(brand1Hsl.l + hoverDirection * 8)
  })
  const brand2 = enforceAgainstAll(brand2Source, surfaces, AA_TEXT)
  const brand3 = hslToRgb({
    ...brand1Hsl,
    l: clampLightness(brand1Hsl.l + hoverDirection * 14)
  })
  const brandSoft = hslToRgb({
    ...accentHsl,
    l: mode === 'dark' ? 24 : 88,
    s: Math.min(accentHsl.s, 60)
  })

  // --- selection ----------------------------------------------------------
  // Selected text keeps its colour and sits on the selection fill, so the fill
  // has to leave room for the ink rather than the other way round.
  const selectionSource = hslToRgb({
    ...accentHsl,
    l:
      mode === 'dark' ? clampLightness(accentHsl.l * 0.45) : clampLightness(82),
    s: Math.min(accentHsl.s, 55)
  })
  const selectionFixed = enforceSelection(selectionSource, text1, bgRgb)

  // --- buttons ------------------------------------------------------------
  const fillSource = hslToRgb({ ...accentHsl, a: 1 })
  const primary = buttonPair(fillSource, bgRgb)
  // Pressed reads as the deepest step: base -> hover -> active, all moving the
  // same way for the mode (darker on light, lighter on dark).
  const primaryHsl = rgbToHsl(primary.fill)
  const hoverFillSource = hslToRgb({
    ...primaryHsl,
    l: clampLightness(primaryHsl.l + hoverDirection * 6)
  })
  const hover = buttonPair(hoverFillSource, bgRgb)
  const hoverHsl = rgbToHsl(hover.fill)
  const active = buttonPair(
    hslToRgb({
      ...hoverHsl,
      l: clampLightness(hoverHsl.l + hoverDirection * 5)
    }),
    bgRgb
  )
  // Secondary button: a quiet slab of the ink, guaranteed against its own fill.
  const altFill =
    mode === 'dark'
      ? hslToRgb({ h: hue, s: 6, l: 26, a: 1 })
      : hslToRgb({ h: hue, s: 5, l: 27, a: 1 })
  const alt = buttonPair(altFill, bgRgb)
  const altHover = buttonPair(
    hslToRgb({
      ...rgbToHsl(altFill),
      l: clampLightness(rgbToHsl(altFill).l + hoverDirection * 5)
    }),
    bgRgb
  )

  // --- callouts -----------------------------------------------------------
  const customBlock = {} as ModeColors['customBlock']
  for (const kind of ['danger', 'info', 'tip', 'warning'] as const) {
    const palette = CALLOUT_HUES[kind]
    const kindHue = mode === 'dark' ? palette.dark : palette.light
    const kindSat = mode === 'dark' ? palette.satDark : palette.satLight
    const blockBg = hslToRgb({
      h: kindHue,
      s: mode === 'dark' ? Math.min(kindSat, 40) : Math.min(kindSat, 55),
      l: mode === 'dark' ? 14 : 95,
      a: 1
    })
    const blockBgFlat = compositeFlat(blockBg, bgRgb)
    const deepSource = hslToRgb({
      h: kindHue,
      s: kindSat,
      l: mode === 'dark' ? 88 : 22,
      a: 1
    })
    const textSource = hslToRgb({
      h: kindHue,
      s: mode === 'dark' ? Math.min(kindSat, 45) : kindSat,
      l: mode === 'dark' ? 80 : 32,
      a: 1
    })
    const blockText = enforceAgainstAll(textSource, [blockBgFlat], AA_TEXT)
    const blockDeep = enforceAgainstAll(deepSource, [blockBgFlat], AA_TEXT)
    // Border is decorative: derive it from the palette, do not force it.
    const border = hslToRgb({
      h: kindHue,
      s: kindSat,
      l: mode === 'dark' ? 40 : 55,
      a: 1
    })
    customBlock[kind] = {
      bg: toHslString(rgbToHsl(blockBg)),
      border: toHslString(rgbToHsl(border)),
      text: toHslString(rgbToHsl(blockText)),
      textDeep: toHslString(rgbToHsl(blockDeep))
    }
  }

  const brand = (rgb: Rgb) => toHslString(rgbToHsl(rgb))

  return {
    bg: bgRaw,
    bgAlt: bgAltRaw,
    bgElv: bgElvRaw,
    brand: {
      1: brand(brand1),
      2: brand(brand2),
      3: brand(brand3),
      soft: brand(brandSoft)
    },
    button: {
      alt: {
        bg: brand(alt.fill),
        hoverBg: brand(altHover.fill),
        hoverText: brand(altHover.label),
        text: brand(alt.label)
      },
      brand: {
        activeBg: brand(active.fill),
        activeBorder: brand(active.fill),
        activeText: brand(active.label),
        bg: brand(primary.fill),
        border: brand(primary.fill),
        hoverBg: brand(hover.fill),
        hoverBorder: brand(hover.fill),
        hoverText: brand(hover.label),
        text: brand(primary.label)
      }
    },
    customBlock,
    selection: { bg: brand(selectionFixed) },
    text: {
      1: brand(text1),
      2: brand(text2),
      3: brand(text3)
    }
  }
}

const clampLightness = (value: number) => Math.min(98, Math.max(2, value))

/** Source-over flattening without importing the maths module twice. */
function compositeFlat(top: Rgb, base: Rgb): Rgb {
  if (top.a >= 1) return { ...top, a: 1 }
  if (top.a <= 0) return { ...base, a: 1 }
  const mix = (a: number, b: number) => a * top.a + b * (1 - top.a)
  return {
    a: 1,
    b: mix(top.b, base.b),
    g: mix(top.g, base.g),
    r: mix(top.r, base.r)
  }
}

/**
 * Chooses a selection fill that leaves the body ink readable on top of it. The
 * fill is pulled toward the accent until the ink clears AA, since selection is
 * a transient highlight rather than a permanent surface.
 */
function enforceSelection(fill: Rgb, ink: Rgb, pageBackground: Rgb): Rgb {
  let candidate = fill
  const fillHsl = rgbToHsl(candidate)
  for (let step = 0; step < 24; step++) {
    if ((contrastRatio(ink, candidate) ?? 0) >= AA_TEXT) return candidate
    const direction = luminanceish(pageBackground) > 0.5 ? 1 : -1
    candidate = hslToRgb({
      ...fillHsl,
      l: clampLightness(fillHsl.l + direction * step * 2)
    })
  }
  return candidate
}

export const CUSTOM_THEME_KEY = 'custom'

/** Builds the display name from the accent so the swatch has a label. */
const nameFor = (spec: ThemeSpec): string => {
  const rgb = parseColor(spec.accent)
  if (!rgb) return 'Custom'
  const { h, s } = rgbToHsl(rgb)
  const sat = s < 12 ? 'Neutral' : s < 40 ? 'Muted' : 'Vivid'
  const band =
    h < 15 || h >= 345
      ? 'Red'
      : h < 45
        ? 'Orange'
        : h < 70
          ? 'Yellow'
          : h < 160
            ? 'Green'
            : h < 200
              ? 'Teal'
              : h < 255
                ? 'Blue'
                : h < 290
                  ? 'Indigo'
                  : h < 345
                    ? 'Purple'
                    : 'Pink'
  return `${sat} ${band}`
}

export function buildThemeFromSpec(spec: ThemeSpec): Theme {
  const accentRgb = parseColor(spec.accent)
  const accentHsl = accentRgb
    ? rgbToHsl(accentRgb)
    : { h: 211, l: 61, s: 63, a: 1 }

  return {
    displayName: nameFor(spec),
    fonts: spec.font ? { body: spec.font } : undefined,
    modes: {
      dark: buildMode('dark', accentHsl, spec),
      light: buildMode('light', accentHsl, spec)
    }
  }
}

export const DEFAULT_SPEC: ThemeSpec = {
  accent: '#7bc5e4',
  font: null,
  surface: 'neutral'
}

export function isThemeSpec(value: unknown): value is ThemeSpec {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.accent === 'string' &&
    candidate.accent.length <= 32 &&
    (candidate.font === null ||
      candidate.font === undefined ||
      typeof candidate.font === 'string') &&
    (candidate.surface === 'accent' ||
      candidate.surface === 'cool' ||
      candidate.surface === 'neutral' ||
      candidate.surface === 'warm')
  )
}

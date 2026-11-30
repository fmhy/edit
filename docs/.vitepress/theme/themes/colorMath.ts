/**
 *  Copyright (c) 2026 FMHY. Apache License 2.0.
 *
 *  Dependency-free colour maths used by the theme builder and the contrast
 *  auditor. Everything accepts the string forms the site already ships with:
 *  hex, `rgb()`/`rgba()`, `hsl()`/`hsla()` and `color(srgb ...)`. Anything it
 *  cannot resolve returns `null` rather than guessing, so callers can skip a
 *  measurement instead of failing a theme on a bogus number.
 */

export interface Rgb {
  r: number
  g: number
  b: number
  a: number
}

export interface Hsl {
  h: number
  s: number
  l: number
  a: number
}

const NAMED: Record<string, string> = {
  transparent: 'rgba(0,0,0,0)',
  black: '#000000',
  white: '#ffffff',
  red: '#ff0000',
  green: '#008000',
  blue: '#0000ff',
  yellow: '#ffff00',
  orange: '#ffa500',
  purple: '#800080',
  gray: '#808080',
  grey: '#808080'
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))

const round = (value: number, places = 3) => {
  const factor = 10 ** places
  return Math.round(value * factor) / factor
}

function parseHex(input: string): Rgb | null {
  const hex = input.slice(1)
  const expanded =
    hex.length === 3 || hex.length === 4
      ? hex
          .split('')
          .map((char) => char + char)
          .join('')
      : hex
  if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(expanded)) return null
  return {
    r: Number.parseInt(expanded.slice(0, 2), 16),
    g: Number.parseInt(expanded.slice(2, 4), 16),
    b: Number.parseInt(expanded.slice(4, 6), 16),
    a:
      expanded.length === 8
        ? round(Number.parseInt(expanded.slice(6, 8), 16) / 255, 4)
        : 1
  }
}

const channel = (token: string): number | null => {
  const value = token.trim()
  if (value.endsWith('%')) {
    const percent = Number.parseFloat(value)
    return Number.isNaN(percent) ? null : round((percent / 100) * 255, 2)
  }
  const num = Number.parseFloat(value)
  return Number.isNaN(num) ? null : clamp(num, 0, 255)
}

const alphaOf = (token?: string): number => {
  if (token === undefined) return 1
  const trimmed = token.trim()
  if (trimmed.endsWith('%')) {
    const percent = Number.parseFloat(trimmed)
    return Number.isNaN(percent) ? 1 : clamp(percent / 100, 0, 1)
  }
  const num = Number.parseFloat(trimmed)
  return Number.isNaN(num) ? 1 : clamp(num, 0, 1)
}

/**
 * Parses one colour value. Returns `null` for anything unresolved (system
 * colours, `oklch()`, gradients, keywords we do not know) so the caller can
 * treat it as "no measurement" instead of "failed measurement".
 */
export function parseColor(input?: string | null): Rgb | null {
  if (!input) return null
  const raw = input.trim().toLowerCase()
  if (!raw || raw === 'none' || raw === 'currentcolor') return null

  if (raw.startsWith('#')) return parseHex(raw)

  const named = NAMED[raw]
  if (named) return parseColor(named)

  const fn = /^([a-z-]+)\s*\(([^)]*)\)$/.exec(raw)
  if (!fn) return null
  const kind = fn[1]
  // Legacy syntax separates all four with commas; modern syntax uses spaces and
  // puts the alpha after a slash. Split the slash off first so the alpha is
  // never mistaken for a fourth component (or dropped, as it was before).
  const slashIndex = fn[2].indexOf('/')
  const componentText =
    slashIndex === -1 ? fn[2] : fn[2].slice(0, slashIndex)
  const slashAlpha =
    slashIndex === -1 ? undefined : fn[2].slice(slashIndex + 1)
  const parts = componentText.split(/[,\s]+/).filter(Boolean)

  if (kind === 'rgb' || kind === 'rgba') {
    if (parts.length < 3) return null
    const r = channel(parts[0])
    const g = channel(parts[1])
    const b = channel(parts[2])
    if (r === null || g === null || b === null) return null
    return {
      r,
      g,
      b,
      a: alphaOf(slashAlpha ?? parts[3])
    }
  }

  if (kind === 'hsl' || kind === 'hsla') {
    if (parts.length < 3) return null
    const h = Number.parseFloat(parts[0])
    const s = Number.parseFloat(parts[1])
    const l = Number.parseFloat(parts[2])
    if (Number.isNaN(h) || Number.isNaN(s) || Number.isNaN(l)) return null
    return hslToRgb({
      h: ((h % 360) + 360) % 360,
      s: parts[1].trim().endsWith('%')
        ? clamp(s, 0, 100)
        : clamp(s * 100, 0, 100),
      l: parts[2].trim().endsWith('%')
        ? clamp(l, 0, 100)
        : clamp(l * 100, 0, 100),
      a: alphaOf(slashAlpha ?? parts[3])
    })
  }

  if (kind === 'color') {
    // `color(srgb 0.1 0.2 0.3 / 0.5)` only; other colour spaces are left
    // unresolved here rather than approximated as sRGB.
    const colorParts = componentText.split(/[,\s]+/).filter(Boolean)
    if (!colorParts[0]?.startsWith('srgb')) return null
    const rest = colorParts.slice(1)
    if (rest.length < 3) return null
    const toByte = (token: string): number | null => {
      const num = Number.parseFloat(token)
      if (Number.isNaN(num)) return null
      return round(clamp(num, 0, 1) * 255, 2)
    }
    const r = toByte(rest[0])
    const g = toByte(rest[1])
    const b = toByte(rest[2])
    if (r === null || g === null || b === null) return null
    return { r, g, b, a: alphaOf(slashAlpha) }
  }

  return null
}

export function hslToRgb({ h, s, l, a }: Hsl): Rgb {
  const sat = clamp(s, 0, 100) / 100
  const light = clamp(l, 0, 100) / 100
  const chroma = (1 - Math.abs(2 * light - 1)) * sat
  const hue = (((h % 360) + 360) % 360) / 60
  const x = chroma * (1 - Math.abs((hue % 2) - 1))
  const stages: Array<[number, number, number]> = [
    [chroma, x, 0],
    [x, chroma, 0],
    [0, chroma, x],
    [0, x, chroma],
    [x, 0, chroma],
    [chroma, 0, x]
  ]
  const [r1, g1, b1] = stages[Math.floor(hue) % 6] ?? [0, 0, 0]
  const m = light - chroma / 2
  return {
    r: round((r1 + m) * 255, 2),
    g: round((g1 + m) * 255, 2),
    b: round((b1 + m) * 255, 2),
    a
  }
}

export function rgbToHsl({ r, g, b, a }: Rgb): Hsl {
  const rn = clamp(r, 0, 255) / 255
  const gn = clamp(g, 0, 255) / 255
  const bn = clamp(b, 0, 255) / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const delta = max - min
  const light = (max + min) / 2
  let hue = 0
  let sat = 0
  if (delta !== 0) {
    sat = delta / (1 - Math.abs(2 * light - 1))
    if (max === rn) hue = (gn - bn) / delta
    else if (max === gn) hue = (bn - rn) / delta + 2
    else hue = (rn - gn) / delta + 4
    hue = (hue * 60 + 360) % 360
  }
  return {
    h: round(hue, 2),
    s: round(clamp(sat, 0, 1) * 100, 2),
    l: round(light * 100, 2),
    a
  }
}

/** WCAG 2.1 relative luminance. */
export function luminance(rgb: Rgb): number {
  const encode = (byte: number) => {
    const channel = clamp(byte, 0, 255) / 255
    return channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4
  }
  return round(
    0.2126 * encode(rgb.r) + 0.7152 * encode(rgb.g) + 0.0722 * encode(rgb.b),
    5
  )
}

/** WCAG 2.1 contrast ratio, 1 to 21, unrounded. */
export function contrastRaw(a: Rgb, b: Rgb): number | null {
  const lumA = luminance(a)
  const lumB = luminance(b)
  if (!Number.isFinite(lumA) || !Number.isFinite(lumB)) return null
  const lighter = Math.max(lumA, lumB)
  const darker = Math.min(lumA, lumB)
  return (lighter + 0.05) / (darker + 0.05)
}

/** WCAG 2.1 contrast ratio, 1 to 21. */
export function contrastRatio(a: Rgb | string, b: Rgb | string): number | null {
  const rgbA = typeof a === 'string' ? parseColor(a) : a
  const rgbB = typeof b === 'string' ? parseColor(b) : b
  if (!rgbA || !rgbB) return null
  const ratio = contrastRaw(rgbA, rgbB)
  return ratio === null ? null : round(ratio, 2)
}

/** Source-over compositing of `top` onto opaque `bottom`. */
export function composite(top: Rgb, bottom: Rgb): Rgb {
  if (top.a >= 1) return { ...top, a: 1 }
  if (top.a <= 0) return { ...bottom, a: 1 }
  const mix = (a: number, b: number) => round(a * top.a + b * (1 - top.a), 2)
  return {
    r: mix(top.r, bottom.r),
    g: mix(top.g, bottom.g),
    b: mix(top.b, bottom.b),
    a: 1
  }
}

/** Flatten a colour stack (first = backmost) onto an opaque base. */
export function flatten(layers: Rgb[], base: Rgb): Rgb {
  return layers.reduce((acc, layer) => composite(layer, acc), {
    ...base,
    a: 1
  })
}

export const toHex = ({ r, g, b }: Rgb): string => {
  const byte = (value: number) =>
    Math.round(clamp(value, 0, 255))
      .toString(16)
      .padStart(2, '0')
  return `#${byte(r)}${byte(g)}${byte(b)}`
}

export const toHslString = ({ h, s, l, a }: Hsl): string =>
  a < 1
    ? `hsla(${round(h, 2)}, ${round(s, 2)}%, ${round(l, 2)}%, ${round(a, 4)})`
    : `hsl(${round(h, 2)}, ${round(s, 2)}%, ${round(l, 2)}%)`

export const toRgbString = (rgb: Rgb): string =>
  rgb.a < 1
    ? `rgba(${Math.round(rgb.r)}, ${Math.round(rgb.g)}, ${Math.round(rgb.b)}, ${round(rgb.a, 4)})`
    : `rgb(${Math.round(rgb.r)}, ${Math.round(rgb.g)}, ${Math.round(rgb.b)})`

/**
 * Which of two candidates reads better against `bg`? Used to keep an accent
 * colour legible whether it lands on a light or a dark surface.
 */
export function readableOn(
  bg: Rgb,
  light: Rgb = { r: 255, g: 255, b: 255, a: 1 },
  dark: Rgb = { r: 15, g: 23, b: 42, a: 1 }
): Rgb {
  const ratioLight = contrastRatio(light, bg) ?? 0
  const ratioDark = contrastRatio(dark, bg) ?? 0
  return ratioLight >= ratioDark ? light : dark
}

/**
 * Nudges a colour's lightness until it clears `target` against `bg`, keeping
 * hue and saturation intact. Binary search, so the result is the smallest
 * change that works rather than a jump to pure black or white. Returns the
 * original colour when it already passes, or when nothing can pass (a hue
 * that is simply too close to its background).
 */
export function meetContrast(
  colour: Rgb,
  bg: Rgb,
  target = 4.5
): { rgb: Rgb; hsl: Hsl; ratio: number; adjusted: boolean } {
  const start = rgbToHsl(colour)
  const existing = contrastRaw(colour, bg) ?? 0
  if (existing >= target) {
    return {
      rgb: colour,
      hsl: start,
      ratio: round(existing, 2),
      adjusted: false
    }
  }

  // Gate on the unrounded ratio: rounding here would let a colour that lands
  // at 4.494 pass a 4.5 threshold.
  const ratioAt = (lightness: number) =>
    contrastRaw(hslToRgb({ ...start, l: lightness }), bg) ?? 0

  // Try darkening first, then lightening. Whichever extreme clears the target
  // defines the bracket we binary-search inside, so the fix stays the smallest
  // lightness change that works rather than a jump to black or white.
  const brackets: Array<[number, number]> = [
    [start.l, 0],
    [start.l, 100]
  ]
  for (const [from, to] of brackets) {
    if (ratioAt(to) < target) continue
    let lo = from
    let hi = to
    let best: number | null = null
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2
      if (ratioAt(mid) >= target) {
        best = mid
        hi = mid
      } else {
        lo = mid
      }
    }
    if (best === null) continue
    const hsl: Hsl = { ...start, l: round(best, 2) }
    const rgb = hslToRgb(hsl)
    return {
      rgb,
      hsl,
      ratio: round(contrastRaw(rgb, bg) ?? target, 2),
      adjusted: true
    }
  }

  // The hue is too close to its background for any lightness to work.
  return { rgb: colour, hsl: start, ratio: round(existing, 2), adjusted: false }
}

/**
 *  Copyright (c) 2026 FMHY. Apache License 2.0.
 *
 *  Unit tests for the colour maths behind the custom theme builder. This module
 *  is self-contained (no bundler-style relative imports), so it runs under a
 *  plain `node --test` alongside the other test files.
 *
 *  The builder's guarantee rests on two functions: `contrastRatio` must match
 *  WCAG 2.1 exactly, and `meetContrast` must reach the requested threshold
 *  without changing the hue. Everything else in the theme pipeline is derived
 *  from those two.
 */

import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  composite,
  contrastRatio,
  hslToRgb,
  luminance,
  meetContrast,
  parseColor,
  readableOn,
  rgbToHsl,
  toHex
} from '../docs/.vitepress/theme/themes/colorMath.ts'

describe('parseColor', () => {
  it('reads the formats the site actually ships with', () => {
    assert.deepEqual(parseColor('#ffffff'), { r: 255, g: 255, b: 255, a: 1 })
    assert.deepEqual(parseColor('#fff'), { r: 255, g: 255, b: 255, a: 1 })
    assert.deepEqual(parseColor('rgb(26, 26, 26)'), {
      r: 26,
      g: 26,
      b: 26,
      a: 1
    })
    assert.deepEqual(parseColor('rgba(23, 23, 23, 0.8)'), {
      r: 23,
      g: 23,
      b: 23,
      a: 0.8
    })
    assert.deepEqual(parseColor('rgb(0 0 0 / 0.5)'), {
      r: 0,
      g: 0,
      b: 0,
      a: 0.5
    })
  })

  it('converts hsl the way the theme configs write it', () => {
    // The swarm accent: hsl(211, 63%, 61%).
    const rgb = parseColor('hsl(211, 63%, 61%)')
    assert.ok(Math.abs(rgb.r - 92.9) < 0.5)
    assert.ok(Math.abs(rgb.g - 153.5) < 0.5)
    assert.ok(Math.abs(rgb.b - 218.2) < 0.5)
  })

  it('returns null rather than guessing at anything it cannot resolve', () => {
    assert.equal(parseColor('oklch(50% 0.2 200)'), null)
    assert.equal(parseColor('linear-gradient(red, blue)'), null)
    assert.equal(parseColor('var(--vp-c-bg)'), null)
    assert.equal(parseColor(''), null)
    assert.equal(parseColor(null), null)
  })
})

describe('contrastRatio', () => {
  it('matches the WCAG 2.1 extremes', () => {
    assert.equal(contrastRatio('#000000', '#ffffff'), 21)
    assert.equal(contrastRatio('#ffffff', '#ffffff'), 1)
  })

  it('is symmetric', () => {
    assert.equal(
      contrastRatio('#7bc5e4', '#f8fafc'),
      contrastRatio('#f8fafc', '#7bc5e4')
    )
  })

  it('matches the published ratio for a known pair', () => {
    // #767676 on white is the lightest grey that clears 4.5:1.
    assert.ok(contrastRatio('#767676', '#ffffff') >= 4.5)
    assert.ok(contrastRatio('#777777', '#ffffff') < 4.5)
  })

  it('returns null for unresolvable input instead of a fake number', () => {
    assert.equal(contrastRatio('oklch(50% 0.2 200)', '#ffffff'), null)
  })

  it('computes relative luminance per sRGB', () => {
    assert.equal(luminance(parseColor('#000000')), 0)
    assert.equal(luminance(parseColor('#ffffff')), 1)
  })
})

describe('hsl round trip', () => {
  it('preserves hue for the primary colours', () => {
    assert.equal(rgbToHsl(parseColor('#ff0000')).h, 0)
    assert.equal(rgbToHsl(parseColor('#00ff00')).h, 120)
    assert.equal(rgbToHsl(parseColor('#0000ff')).h, 240)
  })

  it('survives hsl -> rgb -> hsl', () => {
    for (const hue of [0, 45, 120, 199, 240, 310, 359]) {
      const original = { a: 1, h: hue, l: 55, s: 60 }
      const back = rgbToHsl(hslToRgb(original))
      assert.ok(Math.abs(back.h - hue) < 0.5, `hue ${hue} came back ${back.h}`)
      assert.ok(Math.abs(back.l - 55) < 0.5)
      assert.ok(Math.abs(back.s - 60) < 0.5)
    }
  })
})

describe('meetContrast', () => {
  const lightPage = parseColor('#f8fafc')
  const darkPage = parseColor('#171717')

  it('reaches the threshold on a light surface for every accent hue', () => {
    for (const hex of ['#7bc5e4', '#e05d9a', '#94a3b8', '#f59e0b', '#22c55e']) {
      const result = meetContrast(parseColor(hex), lightPage, 4.5)
      assert.ok(
        result.ratio >= 4.5,
        `${hex} only reached ${result.ratio} on light`
      )
      assert.equal(
        Math.abs(result.hsl.h - rgbToHsl(parseColor(hex)).h) < 0.5,
        true,
        `${hex} changed hue`
      )
    }
  })

  it('leaves a colour alone when it already passes', () => {
    const result = meetContrast(parseColor('#7bc5e4'), darkPage, 4.5)
    assert.equal(result.adjusted, false)
    assert.equal(toHex(result.rgb), '#7bc5e4')
  })

  it('never rounds a passing result down below the threshold', () => {
    // A colour that lands at 4.494 must not be reported as 4.5.
    const result = meetContrast(parseColor('#7bc5e4'), lightPage, 4.5)
    assert.ok(result.ratio >= 4.5)
    assert.ok(contrastRatio(result.rgb, lightPage) >= 4.5)
  })

  it('reports failure honestly when the threshold cannot be reached', () => {
    // 20:1 is only achievable with near-black on near-white, so asking for it
    // against a mid surface must fail loudly rather than pretend to succeed.
    const result = meetContrast(
      parseColor('#7bc5e4'),
      parseColor('#808080'),
      20
    )
    assert.equal(result.adjusted, false)
    assert.ok(result.ratio < 20)
  })

  it('still darkens a grey that looks hopeless at first glance', () => {
    // #808080 on #818181 is about 1:1, but black-on-#818181 clears 4.5:1, so
    // the function is expected to find that, not give up.
    const result = meetContrast(
      parseColor('#808080'),
      parseColor('#818181'),
      4.5
    )
    assert.equal(result.adjusted, true)
    assert.ok(result.ratio >= 4.5)
  })
})

describe('composite and readableOn', () => {
  it('flattens alpha the way a browser paints it', () => {
    const grey = composite(
      parseColor('rgba(255, 255, 255, 0.5)'),
      parseColor('#000000')
    )
    assert.equal(toHex(grey), '#808080')
  })

  it('keeps an opaque colour untouched', () => {
    assert.equal(
      toHex(composite(parseColor('#abcdef'), parseColor('#000000'))),
      '#abcdef'
    )
  })

  it('picks the pole that reads on the given background', () => {
    assert.equal(toHex(readableOn(parseColor('#f8fafc'))), '#0f172a')
    assert.equal(toHex(readableOn(parseColor('#171717'))), '#ffffff')
  })
})

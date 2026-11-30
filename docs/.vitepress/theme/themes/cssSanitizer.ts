/**
 *  Copyright (c) 2026 FMHY. Apache License 2.0.
 *
 *  User-authored CSS is untrusted input: it gets applied to the live document,
 *  so it must never be able to fetch a resource, reach a protocol handler, run
 *  script, or hide the controls the user needs in order to undo it. This module
 *  parses the stylesheet properly (including nested at-rules such as `@media`
 *  and `@keyframes`), keeps what is safe, and reports what it dropped so the
 *  panel can explain itself instead of silently mangling the theme.
 *
 *  Two kinds of rejection:
 *   - errors: the sheet is structurally unsound, oversized, or uses a banned
 *     at-rule. Nothing is applied, because half a stylesheet is worse than none.
 *   - warnings: one declaration or selector was dropped because it could load a
 *     resource or break the page chrome. Everything else still applies.
 */

export interface SanitizeResult {
  css: string
  errors: string[]
  warnings: string[]
}

const MAX_LENGTH = 20_000
const MAX_DEPTH = 6

/**
 * Properties a theme must never set on ordinary rules. These are the ones that
 * can hide or relocate the appearance controls (leaving no way to undo), build
 * an overlay above the page, or swallow clicks.
 */
const LOCKED_PROPERTIES = new Set([
  '-moz-appearance',
  '-moz-binding',
  '-webkit-appearance',
  'all',
  'appearance',
  'behavior',
  'bottom',
  'clear',
  'clip',
  'clip-path',
  'contain',
  'counter-increment',
  'counter-reset',
  'cursor',
  'display',
  'float',
  'inset',
  'inset-block',
  'inset-inline',
  'isolation',
  'left',
  'opacity',
  'overflow',
  'pointer-events',
  'position',
  'right',
  'scroll-snap-type',
  'src',
  'top',
  'touch-action',
  'transform-origin',
  'unicode-range',
  'user-select',
  'visibility',
  'will-change',
  'z-index'
])

/**
 * Inside `@keyframes` these describe an effect on a property rather than a way
 * to hide UI, and the global-selector bans below already stop a theme from
 * targeting the chrome.
 */
const KEYFRAME_ALLOWED = new Set(['opacity', 'transform', 'visibility'])

/** Values that imply a network fetch, a handler, or script. */
const BANNED_VALUE_PATTERNS: Array<[RegExp, string]> = [
  [/\bimport\s*\(/i, 'CSS import()'],
  [/-moz-binding/i, '-moz-binding'],
  [/behavior\s*:/i, 'behavior'],
  [
    /(?:^|[^\w-])(?:about|blob|data|file|javascript|vbscript):/i,
    'a protocol handler'
  ],
  [/expression\s*\(/i, 'expression()'],
  [/image-set\s*\(/i, 'image-set()'],
  [/paint\s*\(/i, 'paint()'],
  [/progid\s*:/i, 'a legacy ActiveX filter'],
  [/selector\s*\(/i, 'selector()'],
  [/url\s*\(/i, 'url()'],
  [/\\0000[0-9a-f]*|\\[0-9a-f]{5,6}/i, 'an encoded escape']
]

/** At-rules that always fetch or always restructure the document. */
const BANNED_AT_RULES = /^(?:charset|import|link|namespace)$/i

/** At-rules whose body is a nested rule list we recurse into. */
const NESTED_AT_RULES =
  /^(?:container|document|layer|media|scope|starting-style|supports|(?:-\w+-)?keyframes)$/i

/**
 * Selectors that would restyle the document, the page chrome, or every element.
 * A custom theme may restyle content; it may not move the controls that turn it
 * off, which is how a theme becomes impossible to remove.
 */
const GLOBAL_SELECTOR_PATTERNS: Array<[RegExp, string]> = [
  [
    /^(?:body|button|canvas|embed|form|head|html|iframe|input|link|meta|object|script|select|style|textarea)(?![\w-])/i,
    'a document or control element'
  ],
  [/^:root(?![\w-])/i, ':root'],
  [/^\*(?![\w.:#[])/i, 'the universal selector'],
  [
    /^(?:#app\b|#root\b|\.(?:VPNav|VPAppearance|AppearancePanel|ThemeDropdown|ColorPicker|color-picker-container|compact-theme-picker|desktop-theme-picker|theme-dropdown|feedback|Feedback)(?:[\s.,:#[]|$))/i,
    'the site navigation, appearance panel, or feedback widget'
  ],
  [
    /\b(?:onclick|onload|onerror|onmouseover|onfocus|onblur|on\w+)\s*=/i,
    'an event handler'
  ],
  [
    /\[[^\]]*(?:href|src|style|action|data-[a-z-]+)\s*[~^$*|]?=\s*["']?(?:javascript|data|vbscript|blob|file):/i,
    'a handler-bearing attribute'
  ]
]

const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, ' ')

const truncate = (value: string) =>
  value.length > 48 ? `${value.slice(0, 45)}...` : value

const bannedValueReason = (value: string): string | null => {
  for (const [pattern, label] of BANNED_VALUE_PATTERNS) {
    if (pattern.test(value)) return label
  }
  return null
}

interface Parser {
  index: number
  input: string
}

/** Reads the balanced `{ ... }` body starting at the brace. */
function readBlock(parser: Parser): string | null {
  if (parser.input[parser.index] !== '{') return null
  let depth = 0
  const start = parser.index
  for (; parser.index < parser.input.length; parser.index++) {
    const char = parser.input[parser.index]
    if (char === '{') depth++
    else if (char === '}') {
      depth--
      if (depth === 0) {
        const body = parser.input.slice(start + 1, parser.index)
        parser.index++
        return body
      }
    }
  }
  return null
}

/** Splits a block body on top-level semicolons, ignoring those inside
 * parentheses or quotes (a `calc()` or a quoted font name may contain one). */
function splitDeclarations(body: string): string[] {
  const out: string[] = []
  let depth = 0
  let quote: string | null = null
  let current = ''
  for (const char of body) {
    if (quote) {
      current += char
      if (char === quote) quote = null
      continue
    }
    if (char === '"' || char === "'") {
      quote = char
      current += char
      continue
    }
    if (char === '(' || char === '[') depth++
    else if (char === ')' || char === ']') depth = Math.max(0, depth - 1)
    else if (char === ';' && depth === 0) {
      out.push(current)
      current = ''
      continue
    }
    current += char
  }
  out.push(current)
  return out.filter((entry) => entry.trim())
}

/** Filters the declarations of one block, optionally relaxing the locks. */
function renderDeclarations(
  body: string,
  warnings: string[],
  inKeyframes = false
): string {
  const kept: string[] = []
  for (const declaration of splitDeclarations(body)) {
    const colon = declaration.indexOf(':')
    if (colon < 1) {
      warnings.push(`Ignored "${truncate(declaration)}" (not a declaration).`)
      continue
    }
    const property = declaration.slice(0, colon).trim().toLowerCase()
    const value = declaration.slice(colon + 1).trim()
    if (!value) continue

    if (
      LOCKED_PROPERTIES.has(property) &&
      !(inKeyframes && KEYFRAME_ALLOWED.has(property))
    ) {
      warnings.push(
        `"${property}" is locked so a theme cannot hide or move the site controls; skipped.`
      )
      continue
    }
    const reason = bannedValueReason(value)
    if (reason) {
      warnings.push(
        `"${truncate(property)}" was skipped because its value contains ${reason}.`
      )
      continue
    }
    kept.push(`${property}: ${value}`)
  }
  return kept.join('; ')
}

/**
 * Returns the selectors a theme is allowed to use, or `null` when the whole
 * prelude is unusable. Disallowed selectors are dropped individually, so a list
 * like `.ok, body` still themes `.ok` instead of losing the rule entirely.
 */
function checkSelectors(
  prelude: string,
  errors: string[],
  warnings: string[]
): string | null {
  const kept: string[] = []
  for (const part of prelude.split(',')) {
    const selector = part.trim()
    if (!selector) continue
    const hit = GLOBAL_SELECTOR_PATTERNS.find(([pattern]) =>
      pattern.test(selector)
    )
    if (hit) {
      warnings.push(
        `"${truncate(selector)}" was skipped: a theme cannot restyle ${hit[1]}.`
      )
      continue
    }
    if (/[{}]/.test(selector)) {
      errors.push(`"${truncate(selector)}" is not a valid selector.`)
      continue
    }
    kept.push(selector)
  }
  return kept.length ? kept.join(', ') : null
}

function parseRuleList(
  source: string,
  warnings: string[],
  errors: string[],
  depth: number,
  inKeyframes = false
): string {
  if (depth > MAX_DEPTH) {
    errors.push('Too many nested blocks for a custom theme.')
    return ''
  }
  const parser: Parser = { index: 0, input: source }
  const out: string[] = []

  while (parser.index < parser.input.length) {
    while (/\s/.test(parser.input[parser.index] ?? '')) parser.index++
    if (parser.index >= parser.input.length) break
    if (parser.input[parser.index] === ';') {
      parser.index++
      continue
    }

    // Find the end of this prelude: the first top-level `{` or `;`.
    const preludeStart = parser.index
    let braceAt = -1
    let semicolonAt = -1
    let scanDepth = 0
    for (let i = parser.index; i < parser.input.length; i++) {
      const char = parser.input[i]
      if (char === '{') {
        if (scanDepth === 0) {
          braceAt = i
          break
        }
        scanDepth++
      } else if (char === '}') scanDepth--
      else if (char === ';' && scanDepth === 0) {
        semicolonAt = i
        break
      }
    }

    if (braceAt === -1) {
      const statement = (
        semicolonAt === -1
          ? parser.input.slice(preludeStart)
          : parser.input.slice(preludeStart, semicolonAt)
      ).trim()
      parser.index = semicolonAt === -1 ? parser.input.length : semicolonAt + 1
      if (!statement) continue
      if (statement.startsWith('@')) {
        const name = statement.split(/[\s(]/)[0].replace(/^@/, '')
        if (BANNED_AT_RULES.test(name)) {
          errors.push(`@${name} is not allowed in a custom theme.`)
        } else {
          warnings.push(`@${name || truncate(statement)} was skipped.`)
        }
        continue
      }
      // A bare `prop: value` with no selector is a mistake worth surfacing.
      if (/^(?:--[a-z-]+|[a-z-]+)\s*:/i.test(statement)) {
        errors.push(
          `"${truncate(statement)}" is a declaration outside a rule. Wrap it in a selector block.`
        )
      } else {
        warnings.push(`Ignored "${truncate(statement)}".`)
      }
      continue
    }

    const prelude = parser.input.slice(preludeStart, braceAt).trim()
    parser.index = braceAt
    const body = readBlock(parser)
    if (body === null) {
      errors.push('Unbalanced braces. Close every block before applying.')
      return ''
    }

    if (prelude.startsWith('@')) {
      const name = prelude.split(/[\s(]/)[0].replace(/^@/, '')
      if (BANNED_AT_RULES.test(name)) {
        errors.push(`@${name} is not allowed in a custom theme.`)
        continue
      }
      if (!NESTED_AT_RULES.test(name)) {
        warnings.push(`@${name} is not supported in a custom theme; skipped.`)
        continue
      }
      const nested = parseRuleList(
        body,
        warnings,
        errors,
        depth + 1,
        /keyframes$/i.test(name)
      )
      if (nested.trim()) out.push(`${prelude} {\n${nested}\n}`)
      continue
    }

    if (!prelude) {
      errors.push('A block is missing its selector.')
      return ''
    }
    const allowedSelectors = checkSelectors(prelude, errors, warnings)
    if (errors.length) return ''
    if (!allowedSelectors) continue

    const declarations = renderDeclarations(body, warnings, inKeyframes)
    if (!declarations) continue
    out.push(`${allowedSelectors} { ${declarations} }`)
  }

  return out.join('\n')
}

export function sanitizeCustomCss(input: string): SanitizeResult {
  const errors: string[] = []
  const warnings: string[] = []
  const source = stripComments(String(input ?? ''))

  if (!source.trim()) return { css: '', errors, warnings }

  const opens = (source.match(/\{/g) ?? []).length
  const closes = (source.match(/\}/g) ?? []).length
  if (opens !== closes) {
    return {
      css: '',
      errors: ['Unbalanced braces. Close every block before applying.'],
      warnings
    }
  }
  if (source.length > MAX_LENGTH) {
    return {
      css: '',
      errors: [
        `That stylesheet is over the ${MAX_LENGTH.toLocaleString('en-US')} character limit.`
      ],
      warnings
    }
  }

  const css = parseRuleList(source, warnings, errors, 0)
  if (errors.length) return { css: '', errors, warnings }
  return { css, errors, warnings }
}

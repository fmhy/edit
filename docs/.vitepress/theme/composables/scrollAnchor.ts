import { getScrollOffset } from 'vitepress'

const ANCHOR_SELECTOR =
  '.VPDoc .vp-doc :is(h1, h2, h3, h4, h5, h6, p, li, pre, table, blockquote, .custom-block)'

const findScrollAnchor = (): HTMLElement | null => {
  const candidates = document.querySelectorAll<HTMLElement>(ANCHOR_SELECTOR)
  const offset = Math.max(getScrollOffset() - 16, 0)
  const viewportBottom = window.innerHeight
  let fallback: HTMLElement | null = null

  for (const el of candidates) {
    const rect = el.getBoundingClientRect()
    if (rect.height === 0 || rect.width === 0) continue
    if (rect.top >= offset && rect.top < viewportBottom) return el
    if (rect.top < offset && rect.bottom > offset) fallback = el
  }

  return fallback
}

export const preserveScrollAnchor = (mutate: () => void) => {
  if (typeof window === 'undefined' || window.scrollY <= 1) {
    mutate()
    return
  }

  const anchor = findScrollAnchor()
  if (!anchor) {
    mutate()
    return
  }

  const prevTop = anchor.getBoundingClientRect().top
  mutate()
  const delta = anchor.getBoundingClientRect().top - prevTop

  if (Math.abs(delta) > 0.5) {
    window.scrollTo({
      top: Math.max(0, window.scrollY + delta),
      left: window.scrollX,
      behavior: 'instant' as ScrollBehavior
    })
  }
}

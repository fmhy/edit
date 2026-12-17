/**
 *  Copyright (c) 2026 FMHY. Apache License 2.0.
 */

export const filterExcludedPages = ['/other/contributing']

/**
 * Whether the starred/index filters should stay out of the current page.
 * VitePress routes can include the configured base and, depending on how the
 * page loaded, either a trailing slash or an .html suffix.
 */
export function isFilterExcludedPage(path: string, base = '/'): boolean {
  const basePath = base === '/' ? '' : base.replace(/\/+$/, '')
  let routePath = path

  if (
    basePath &&
    (routePath === basePath || routePath.startsWith(`${basePath}/`))
  ) {
    routePath = routePath.slice(basePath.length)
  }

  routePath = routePath.replace(/\/+$/, '').replace(/\.html$/, '')

  return filterExcludedPages.includes(routePath)
}

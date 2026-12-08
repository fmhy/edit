/**
 *  Copyright (c) 2026 FMHY. Apache License 2.0.
 */

import { isFilterExcludedPage } from './filterExcludedPages.ts'

/**
 * Whether a route change is moving away from a page that suspends the
 * starred/index filters. A nullish or empty previous path means there is no
 * previous page to leave (for example, the first render).
 */
export function isLeavingFilterExcludedPage(
  path: string,
  previousPath: string | null | undefined,
  base = '/'
): boolean {
  return (
    previousPath != null &&
    previousPath !== '' &&
    isFilterExcludedPage(previousPath, base) &&
    !isFilterExcludedPage(path, base)
  )
}

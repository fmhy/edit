/**
 *  Copyright (c) 2025 taskylizard. Apache License 2.0.
 *
 *  Licensed under the Apache License, Version 2.0 (the "License");
 *  you may not use this file except in compliance with the License.
 *  You may obtain a copy of the License at
 *
 *  http://www.apache.org/licenses/LICENSE-2.0
 *
 *  Unless required by applicable law or agreed to in writing, software
 *  distributed under the License is distributed on an "AS IS" BASIS,
 *  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 *  See the License for the specific language governing permissions and
 *  limitations under the License.
 */

import type { ThemeRegistry } from '../types'
import { CUSTOM_THEME_NAME } from '../customTheme'
import { buildThemeFromSpec, DEFAULT_SPEC } from '../themeBuilder'
import { catppuccinTheme } from './catppuccin'
import { colorThemes } from './colors'
import { halloweenTheme } from './halloween'
import { monochromeTheme } from './monochrome'
import { monolithTheme } from './monolith'

/**
 * The hand-built theme. It starts as the default recipe and is rebuilt from
 * localStorage by `ThemeHandler` before it is applied, so the swatch and the
 * applied colours can never disagree.
 */
const customTheme = buildThemeFromSpec(DEFAULT_SPEC)

export const themeRegistry: ThemeRegistry = {
  [CUSTOM_THEME_NAME]: customTheme,
  catppuccin: catppuccinTheme,
  halloween: halloweenTheme,
  monochrome: monochromeTheme,
  monolith: monolithTheme,
  ...colorThemes
}

export {
  catppuccinTheme,
  customTheme,
  halloweenTheme,
  monochromeTheme,
  monolithTheme,
  colorThemes
}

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
import { catppuccinTheme } from './catppuccin'
import { colorThemes } from './colors'
import { draculaTheme } from './dracula'
import { halloweenTheme } from './halloween'
import { monochromeTheme } from './monochrome'
import { monolithTheme } from './monolith'
import { nfoTheme } from './nfo'

export const themeRegistry: ThemeRegistry = {
  catppuccin: catppuccinTheme,
  dracula: draculaTheme,
  halloween: halloweenTheme,
  monochrome: monochromeTheme,
  monolith: monolithTheme,
  nfo: nfoTheme,
  ...colorThemes
}

export {
  catppuccinTheme,
  draculaTheme,
  halloweenTheme,
  monochromeTheme,
  monolithTheme,
  nfoTheme,
  colorThemes
}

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

export type DisplayMode = 'light' | 'dark'

export interface ModeColors {
  // Brand colors
  brand: {
    1: string
    2: string
    3: string
    soft: string
  }

  // Background colors
  bg: string
  bgAlt: string
  bgElv: string

  // Text colors (optional - if not specified, VitePress defaults are used)
  text?: {
    1?: string
    2?: string
    3?: string
  }

  // Border/divider colors (optional - if not specified, VitePress defaults are used)
  borders?: {
    divider?: string
    border?: string
    gutter?: string
  }

  // Button colors
  button: {
    brand: {
      bg: string
      border: string
      text: string
      hoverBorder: string
      hoverText: string
      hoverBg: string
      activeBorder: string
      activeText: string
      activeBg: string
    }
    alt: {
      bg: string
      text: string
      hoverBg: string
      hoverText: string
    }
  }

  // Custom blocks
  customBlock: {
    info: {
      bg: string
      border: string
      text: string
      textDeep: string
    }
    tip: {
      bg: string
      border: string
      text: string
      textDeep: string
    }
    warning: {
      bg: string
      border: string
      text: string
      textDeep: string
    }
    danger: {
      bg: string
      border: string
      text: string
      textDeep: string
    }
  }

  // Selection color
  selection: {
    bg: string
  }

  // Home hero
  home?: {
    heroNameColor: string
    heroNameBackground: string
    heroImageBackground: string
    heroImageFilter: string
  }
}

export type ThemeCategory = 'color' | 'preset' | 'seasonal'

export type ThemePreview =
  | { type: 'image'; src: string; scale?: number; bg?: string }
  | {
      type: 'color'
      value: string
      icon?: string
      border?: boolean
      pixelated?: boolean
      shape?: 'pixel-squircle'
      scrim?: boolean
    }
  | {
      type: 'gradient'
      light: [string, string]
      dark: [string, string]
      icon?: string
    }

export interface ThemeBranding {
  navLogo?: string
  favicon?: string
  faviconType?: string
  appleIcon?: string
  themeColor?: string
  heroImage?: string
  heroUwuImage?: string
}

export interface Theme {
  displayName: string
  modes: {
    light: ModeColors
    dark: ModeColors
  }
  fonts?: {
    body?: string
  }
  branding?: ThemeBranding
}

export interface ThemeEntry {
  id: string
  displayName: string
  category: ThemeCategory
  preview: ThemePreview
  load: () => Promise<Theme>
}

export interface ThemeRegistry {
  [themeName: string]: ThemeEntry
}

export interface ThemeState {
  currentTheme: string
  currentMode: DisplayMode
  theme: Theme | null
}

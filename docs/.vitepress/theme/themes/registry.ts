import type { ColorNames } from './colors'
import type { ThemeEntry, ThemeRegistry } from './types'
import { colors } from '../utils/colors'
import { generateThemeFromColor, normalizeColorName } from './colors'
import nfoIcon from './presets/nfo/swatch-icon.svg'
import christmasIcon from './seasonal/christmas/swatch-icon.svg'
import halloweenIcon from './seasonal/halloween/swatch-icon.svg'

const colorEntries: Record<string, ThemeEntry> = {}

for (const key of Object.keys(colors) as ColorNames[]) {
  const id = `color-${key}`
  colorEntries[id] = {
    id,
    displayName: normalizeColorName(key),
    category: 'color',
    preview: { type: 'color', value: colors[key][500] },
    load: async () => generateThemeFromColor(key)
  }
}

export const presetThemeEntries: readonly ThemeEntry[] = [
  {
    id: 'catppuccin',
    displayName: 'Catppuccin',
    category: 'preset',
    preview: {
      type: 'image',
      src: 'https://raw.githubusercontent.com/catppuccin/catppuccin/main/assets/logos/exports/1544x1544_circle.png'
    },
    load: () => import('./presets/catppuccin').then((m) => m.default)
  },
  {
    id: 'dracula',
    displayName: 'Dracula',
    category: 'preset',
    preview: {
      type: 'image',
      src: 'https://draculatheme.com/images/hero/default.svg',
      scale: 1.45,
      bg: '#282A36'
    },
    load: () => import('./presets/dracula').then((m) => m.default)
  },
  {
    id: 'monochrome',
    displayName: 'Monochrome',
    category: 'preset',
    preview: {
      type: 'color',
      value: 'linear-gradient(135deg, #111111 0% 50%, #F5F5F5 50% 100%)',
      border: true,
      scrim: true
    },
    load: () => import('./presets/monochrome').then((m) => m.default)
  },
  {
    id: 'monolith',
    displayName: 'Monolith',
    category: 'preset',
    preview: {
      type: 'color',
      value:
        'linear-gradient(135deg, #06070B 0% 48%, #F42A8B 48% 68%, #005EFF 68% 100%)',
      border: true
    },
    load: () => import('./presets/monolith').then((m) => m.default)
  },
  {
    id: 'nfo',
    displayName: 'NFO',
    category: 'preset',
    preview: {
      type: 'color',
      value: '#000000',
      icon: nfoIcon,
      border: true,
      pixelated: true,
      shape: 'pixel-squircle'
    },
    load: () => import('./presets/nfo').then((m) => m.default)
  }
]

export const seasonalThemeEntries: readonly ThemeEntry[] = [
  {
    id: 'june',
    displayName: 'June',
    category: 'seasonal',
    preview: {
      type: 'color',
      value:
        'linear-gradient(135deg, #FF3B5C 0% 26.6%, #FF8A00 26.6% 38.3%, #FFD600 38.3% 50%, #22C55E 50% 61.7%, #0EA5E9 61.7% 73.4%, #9333EA 73.4% 100%)'
    },
    load: () => import('./seasonal/june').then((m) => m.default)
  },
  {
    id: 'halloween',
    displayName: 'Halloween',
    category: 'seasonal',
    preview: {
      type: 'color',
      value: 'linear-gradient(135deg, #FF5A1F 15%, #C2410C 50%, #6D28D9 85%)',
      icon: halloweenIcon
    },
    load: () => import('./seasonal/halloween').then((m) => m.default)
  },
  {
    id: 'christmas',
    displayName: 'Christmas',
    category: 'seasonal',
    preview: {
      type: 'color',
      value: 'linear-gradient(135deg, #DC2626 15%, #7F1D1D 50%, #16A34A 85%)',
      icon: christmasIcon
    },
    load: () => import('./seasonal/christmas').then((m) => m.default)
  }
]

export const themeRegistry: ThemeRegistry = {
  ...Object.fromEntries(presetThemeEntries.map((entry) => [entry.id, entry])),
  ...Object.fromEntries(seasonalThemeEntries.map((entry) => [entry.id, entry])),
  ...colorEntries
}

export function isSeasonalTheme(id: string): boolean {
  return themeRegistry[id]?.category === 'seasonal'
}

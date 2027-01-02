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

import type { Theme } from '../../types'
import heroLogoUwuUrl from './hero-logo-uwu.svg'
import heroLogoUrl from './hero-logo.svg'
import navLogoUrl from './nav-logo.svg'

export const christmasTheme: Theme = {
  displayName: 'Christmas',
  branding: {
    navLogo: navLogoUrl,
    favicon: navLogoUrl,
    faviconType: 'image/svg+xml',
    appleIcon: navLogoUrl,
    themeColor: '#B91C1C',
    heroImage: heroLogoUrl,
    heroUwuImage: heroLogoUwuUrl
  },
  modes: {
    light: {
      brand: {
        1: '#B91C1C',
        2: '#991B1B',
        3: '#15803D',
        soft: '#FEE2E2'
      },
      bg: '#f8fafc',
      bgAlt: '#eef2f5',
      bgElv: 'rgba(255, 255, 255, 0.85)',
      text: {
        1: '#1e293b',
        2: '#334155',
        3: '#64748b'
      },
      borders: {
        divider: '#d5e2db',
        border: '#b8ccc1',
        gutter: '#dde6e1'
      },
      button: {
        brand: {
          bg: '#15803D',
          border: '#166534',
          text: '#ffffff',
          hoverBorder: '#14532D',
          hoverText: '#ffffff',
          hoverBg: '#166534',
          activeBorder: '#14532D',
          activeText: '#ffffff',
          activeBg: '#14532D'
        },
        alt: {
          bg: '#484848',
          text: '#f0eeee',
          hoverBg: '#3f3f3f',
          hoverText: '#ffffff'
        }
      },
      customBlock: {
        info: {
          bg: '#e0f2fe',
          border: '#0284c7',
          text: '#075985',
          textDeep: '#0c4a6e'
        },
        tip: {
          bg: '#dcfce7',
          border: '#15803d',
          text: '#166534',
          textDeep: '#14532d'
        },
        warning: {
          bg: '#fef9c3',
          border: '#ca8a04',
          text: '#854d0e',
          textDeep: '#713f12'
        },
        danger: {
          bg: '#fee2e2',
          border: '#dc2626',
          text: '#991b1b',
          textDeep: '#7f1d1d'
        }
      },
      selection: {
        bg: '#fecaca'
      },
      home: {
        heroNameColor: 'transparent',
        heroNameBackground:
          '-webkit-linear-gradient(120deg, #B91C1C 30%, #15803D)',
        heroImageBackground:
          'linear-gradient(-45deg, #DC2626 50%, #16A34A 50%)',
        heroImageFilter: 'blur(44px)'
      }
    },
    dark: {
      brand: {
        1: '#4ADE80',
        2: '#22C55E',
        3: '#EF4444',
        soft: '#14532D'
      },
      bg: '#161a18',
      bgAlt: '#121514',
      bgElv: 'rgba(24, 28, 26, 0.85)',
      borders: {
        divider: '#27362e',
        border: '#384f43',
        gutter: '#1d2822'
      },
      button: {
        brand: {
          bg: '#15803D',
          border: '#16A34A',
          text: '#ffffff',
          hoverBorder: '#22C55E',
          hoverText: '#ffffff',
          hoverBg: '#166534',
          activeBorder: '#4ADE80',
          activeText: '#ffffff',
          activeBg: '#14532D'
        },
        alt: {
          bg: '#484848',
          text: '#f0eeee',
          hoverBg: '#525252',
          hoverText: '#ffffff'
        }
      },
      customBlock: {
        info: {
          bg: '#0f2230',
          border: '#0284c7',
          text: '#bae6fd',
          textDeep: '#e0f2fe'
        },
        tip: {
          bg: '#0c2a20',
          border: '#16a34a',
          text: '#bbf7d0',
          textDeep: '#dcfce7'
        },
        warning: {
          bg: '#3b2c06',
          border: '#ca8a04',
          text: '#fef08a',
          textDeep: '#fef9c3'
        },
        danger: {
          bg: '#3f0a0f',
          border: '#dc2626',
          text: '#fecaca',
          textDeep: '#fee2e2'
        }
      },
      selection: {
        bg: '#7f1d1d'
      },
      home: {
        heroNameColor: 'transparent',
        heroNameBackground:
          '-webkit-linear-gradient(120deg, #FCA5A5 25%, #F8FAFC 55%, #4ADE80 90%)',
        heroImageBackground:
          'linear-gradient(-45deg, #DC2626 50%, #16A34A 50%)',
        heroImageFilter: 'blur(44px)'
      }
    }
  }
}

export default christmasTheme

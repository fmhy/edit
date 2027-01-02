import type { Theme } from '../../types'
import heroLogoUrl from './hero-logo.svg'
import navLogoUrl from './nav-logo.svg'

export const juneTheme: Theme = {
  displayName: 'June',
  branding: {
    navLogo: navLogoUrl,
    favicon: navLogoUrl,
    faviconType: 'image/svg+xml',
    themeColor: '#A855F7',
    heroImage: heroLogoUrl
  },
  modes: {
    light: {
      brand: {
        1: '#9333EA',
        2: '#EC4899',
        3: '#0284C7',
        soft: '#F3E8FF'
      },
      bg: '#faf8fc',
      bgAlt: '#f3eef8',
      bgElv: 'rgba(255, 255, 255, 0.85)',
      text: {
        1: '#1e1b2e',
        2: '#47425b',
        3: '#6f6985'
      },
      button: {
        brand: {
          bg: '#9333EA',
          border: '#7E22CE',
          text: '#ffffff',
          hoverBorder: '#6B21A8',
          hoverText: '#ffffff',
          hoverBg: '#7E22CE',
          activeBorder: '#581C87',
          activeText: '#ffffff',
          activeBg: '#6B21A8'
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
          text: '#0369a1',
          textDeep: '#0c4a6e'
        },
        tip: {
          bg: '#dcfce7',
          border: '#16a34a',
          text: '#15803d',
          textDeep: '#14532d'
        },
        warning: {
          bg: '#fef3c7',
          border: '#d97706',
          text: '#92400e',
          textDeep: '#78350f'
        },
        danger: {
          bg: '#ffe4e6',
          border: '#e11d48',
          text: '#be123c',
          textDeep: '#881337'
        }
      },
      selection: {
        bg: '#e9d5ff'
      },
      home: {
        heroNameColor: 'transparent',
        heroNameBackground:
          'linear-gradient(120deg, #ff6763, #feb044, #fcfd96, #9ee09e, #9ec1ce, #cc99c8)',
        heroImageBackground:
          'linear-gradient(-45deg, #ff6763, #feb044, #9ee09e, #9ec1ce, #cc99c8)',
        heroImageFilter: 'blur(44px)'
      }
    },
    dark: {
      brand: {
        1: '#C084FC',
        2: '#F472B6',
        3: '#38BDF8',
        soft: '#3B0764'
      },
      bg: '#181620',
      bgAlt: '#13111a',
      bgElv: 'rgba(24, 22, 32, 0.85)',
      button: {
        brand: {
          bg: '#A855F7',
          border: '#C084FC',
          text: '#ffffff',
          hoverBorder: '#D8B4FE',
          hoverText: '#ffffff',
          hoverBg: '#9333EA',
          activeBorder: '#E9D5FF',
          activeText: '#ffffff',
          activeBg: '#7E22CE'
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
          bg: '#0c4a6e',
          border: '#0284c7',
          text: '#bae6fd',
          textDeep: '#bae6fd'
        },
        tip: {
          bg: '#052e16',
          border: '#16a34a',
          text: '#bbf7d0',
          textDeep: '#bbf7d0'
        },
        warning: {
          bg: '#451a03',
          border: '#d97706',
          text: '#fde68a',
          textDeep: '#fde68a'
        },
        danger: {
          bg: '#4c0519',
          border: '#e11d48',
          text: '#fecdd3',
          textDeep: '#fecdd3'
        }
      },
      selection: {
        bg: '#581c87'
      },
      home: {
        heroNameColor: 'transparent',
        heroNameBackground:
          'linear-gradient(120deg, #ff6763, #feb044, #fcfd96, #9ee09e, #9ec1ce, #cc99c8)',
        heroImageBackground:
          'radial-gradient(circle at 28% 35%, rgba(255, 59, 92, 0.95), transparent 55%), radial-gradient(circle at 72% 28%, rgba(250, 204, 21, 0.9), transparent 52%), radial-gradient(circle at 68% 72%, rgba(56, 189, 248, 0.95), transparent 55%), radial-gradient(circle at 30% 72%, rgba(168, 85, 247, 0.95), transparent 55%), linear-gradient(135deg, #ff3b5c 0%, #fb923c 22%, #facc15 42%, #4ade80 62%, #38bdf8 80%, #a855f7 100%)',
        heroImageFilter: 'blur(52px)'
      }
    }
  }
}

export default juneTheme

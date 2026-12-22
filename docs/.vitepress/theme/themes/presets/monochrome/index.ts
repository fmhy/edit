import type { Theme } from '../../types'
import heroLogoUwuUrl from './hero-logo-uwu.svg'
import heroLogoUrl from './hero-logo.svg'

import './style.scss'

export const monochromeTheme: Theme = {
  displayName: 'Monochrome',
  branding: {
    heroImage: heroLogoUrl,
    heroUwuImage: heroLogoUwuUrl
  },
  modes: {
    light: {
      brand: {
        1: '#000000',
        2: '#1a1a1a',
        3: '#333333',
        soft: '#F0F0F0'
      },
      bg: '#FFFFFF',
      bgAlt: '#F5F5F5',
      bgElv: '#FFFFFF',
      text: {
        1: '#000000',
        2: '#333333',
        3: '#737373'
      },
      button: {
        brand: {
          bg: '#000000',
          border: '#000000',
          text: '#FFFFFF',
          hoverBorder: '#333333',
          hoverText: '#FFFFFF',
          hoverBg: '#333333',
          activeBorder: '#000000',
          activeText: '#FFFFFF',
          activeBg: '#000000'
        },
        alt: {
          bg: '#666666',
          text: '#FFFFFF',
          hoverBg: '#525252',
          hoverText: '#FFFFFF'
        }
      },
      customBlock: {
        info: {
          bg: '#F5F5F5',
          border: '#000000',
          text: '#000000',
          textDeep: '#000000'
        },
        tip: {
          bg: '#F5F5F5',
          border: '#333333',
          text: '#1a1a1a',
          textDeep: '#000000'
        },
        warning: {
          bg: '#F5F5F5',
          border: '#666666',
          text: '#333333',
          textDeep: '#1a1a1a'
        },
        danger: {
          bg: '#F5F5F5',
          border: '#000000',
          text: '#000000',
          textDeep: '#000000'
        }
      },
      selection: {
        bg: '#CCCCCC'
      },
      home: {
        heroNameColor: '#000000',
        heroNameBackground: '#FFFFFF',
        heroImageBackground:
          'radial-gradient(circle, rgba(0, 0, 0, 0.58) 0%, rgba(0, 0, 0, 0.28) 46%, transparent 74%)',
        heroImageFilter: 'blur(44px)'
      }
    },
    dark: {
      brand: {
        1: '#FFFFFF',
        2: '#E0E0E0',
        3: '#CCCCCC',
        soft: '#333333'
      },
      bg: '#1a1a1a',
      bgAlt: '#171717',
      bgElv: '#242424',
      text: {
        1: '#FFFFFF',
        2: '#CCCCCC',
        3: '#8A8A8A'
      },
      button: {
        brand: {
          bg: '#FFFFFF',
          border: '#FFFFFF',
          text: '#000000',
          hoverBorder: '#CCCCCC',
          hoverText: '#000000',
          hoverBg: '#CCCCCC',
          activeBorder: '#FFFFFF',
          activeText: '#000000',
          activeBg: '#FFFFFF'
        },
        alt: {
          bg: '#808080',
          text: '#000000',
          hoverBg: '#999999',
          hoverText: '#000000'
        }
      },
      customBlock: {
        info: {
          bg: '#1A1A1A',
          border: '#FFFFFF',
          text: '#FFFFFF',
          textDeep: '#FFFFFF'
        },
        tip: {
          bg: '#1A1A1A',
          border: '#CCCCCC',
          text: '#E0E0E0',
          textDeep: '#FFFFFF'
        },
        warning: {
          bg: '#1A1A1A',
          border: '#999999',
          text: '#CCCCCC',
          textDeep: '#E0E0E0'
        },
        danger: {
          bg: '#1A1A1A',
          border: '#FFFFFF',
          text: '#FFFFFF',
          textDeep: '#FFFFFF'
        }
      },
      selection: {
        bg: '#333333'
      },
      home: {
        heroNameColor: '#FFFFFF',
        heroNameBackground: '#000000',
        heroImageBackground:
          'radial-gradient(circle, rgba(255, 255, 255, 0.55) 0%, rgba(255, 255, 255, 0.24) 46%, transparent 74%)',
        heroImageFilter: 'blur(44px)'
      }
    }
  }
}

export default monochromeTheme

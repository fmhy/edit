import type { Theme } from '../../types'

import './style.scss'

const nfoFont = "'PxPlus IBM VGA8', 'Lucida Console', 'Courier New', monospace"

export const nfoTheme: Theme = {
  displayName: 'NFO',
  fonts: {
    body: nfoFont
  },
  modes: {
    light: {
      brand: {
        1: '#000000',
        2: '#222222',
        3: '#666666',
        soft: '#e8e8e8'
      },
      bg: '#ffffff',
      bgAlt: '#f4f4f4',
      bgElv: '#ffffff',
      text: {
        1: '#141414',
        2: '#555555',
        3: '#777777'
      },
      button: {
        brand: {
          bg: '#000000',
          border: '#000000',
          text: '#ffffff',
          hoverBorder: '#000000',
          hoverText: '#000000',
          hoverBg: '#ffffff',
          activeBorder: '#000000',
          activeText: '#ffffff',
          activeBg: '#222222'
        },
        alt: {
          bg: '#f4f4f4',
          text: '#000000',
          hoverBg: '#000000',
          hoverText: '#ffffff'
        }
      },
      customBlock: {
        info: {
          bg: '#f4f4f4',
          border: '#555555',
          text: '#141414',
          textDeep: '#000000'
        },
        tip: {
          bg: '#f4f4f4',
          border: '#555555',
          text: '#141414',
          textDeep: '#000000'
        },
        warning: {
          bg: '#f4f4f4',
          border: '#222222',
          text: '#141414',
          textDeep: '#000000'
        },
        danger: {
          bg: '#f4f4f4',
          border: '#000000',
          text: '#000000',
          textDeep: '#000000'
        }
      },
      selection: {
        bg: '#000000'
      },
      home: {
        heroNameColor: '#000000',
        heroNameBackground: 'none',
        heroImageBackground: 'none',
        heroImageFilter: 'none'
      }
    },
    dark: {
      brand: {
        1: '#ffffff',
        2: '#c2c2c2',
        3: '#767676',
        soft: '#2a2a2a'
      },
      bg: '#000000',
      bgAlt: '#080808',
      bgElv: '#080808',
      text: {
        1: '#c2c2c2',
        2: '#767676',
        3: '#525252'
      },
      button: {
        brand: {
          bg: '#ffffff',
          border: '#ffffff',
          text: '#000000',
          hoverBorder: '#ffffff',
          hoverText: '#ffffff',
          hoverBg: '#000000',
          activeBorder: '#ffffff',
          activeText: '#000000',
          activeBg: '#c2c2c2'
        },
        alt: {
          bg: '#080808',
          text: '#c2c2c2',
          hoverBg: '#ffffff',
          hoverText: '#000000'
        }
      },
      customBlock: {
        info: {
          bg: '#080808',
          border: '#525252',
          text: '#c2c2c2',
          textDeep: '#ffffff'
        },
        tip: {
          bg: '#080808',
          border: '#767676',
          text: '#c2c2c2',
          textDeep: '#ffffff'
        },
        warning: {
          bg: '#080808',
          border: '#c2c2c2',
          text: '#c2c2c2',
          textDeep: '#ffffff'
        },
        danger: {
          bg: '#080808',
          border: '#ffffff',
          text: '#ffffff',
          textDeep: '#ffffff'
        }
      },
      selection: {
        bg: '#ffffff'
      },
      home: {
        heroNameColor: '#ffffff',
        heroNameBackground: 'none',
        heroImageBackground: 'none',
        heroImageFilter: 'none'
      }
    }
  }
}

export default nfoTheme

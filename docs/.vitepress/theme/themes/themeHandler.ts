import type { DisplayMode, ModeColors, Theme, ThemeState } from './types'
import { withBase } from 'vitepress'
import { computed, onMounted, ref } from 'vue'
import { isSeasonalTheme, themeRegistry } from './registry'
import { getActiveSeason } from './seasons'

const DEFAULT_THEME = 'color-swarm'
const STORAGE_KEY_THEME = 'vitepress-theme-name'
const STORAGE_KEY_SEASONAL = 'vitepress-seasonal-theme'
const STORAGE_KEY_SEASONAL_DISMISSED = 'vitepress-seasonal-dismissed'
const STORAGE_KEY_SEASONAL_UNLOCKED = 'vitepress-seasonal-unlocked'
const STORAGE_KEY_MODE = 'vitepress-display-mode'
const STORAGE_KEY_AMOLED = 'vitepress-amoled-enabled'
const STORAGE_KEY_VARS = 'vitepress-theme-vars'
const STORAGE_KEY_VARS_META = 'vitepress-theme-vars-meta'

function normalizeBaseTheme(name?: string | null): string {
  if (!name) return DEFAULT_THEME
  const candidate = themeRegistry[name]
    ? name
    : themeRegistry[`color-${name}`]
      ? `color-${name}`
      : null

  if (!candidate || isSeasonalTheme(candidate)) return DEFAULT_THEME
  return candidate
}

export class ThemeHandler {
  private state = ref<ThemeState>({
    currentTheme: DEFAULT_THEME,
    currentMode: 'light' as DisplayMode,
    theme: null
  })
  private amoledEnabled = ref(false)
  private seasonalUnlocked = ref(false)
  private themeCache = new Map<string, Theme>()
  private prefersDarkMql: MediaQueryList | null = null
  private initialized = false
  private loadToken = 0
  private navLogoToken = 0

  private handleSystemThemeChange = (e: MediaQueryListEvent) => {
    if (!localStorage.getItem(STORAGE_KEY_MODE)) {
      this.state.value.currentMode = e.matches ? 'dark' : 'light'
      this.applyTheme()
    } else {
      this.applyTheme()
    }
  }

  private resolveEffectiveTheme(): string {
    const rawBase = localStorage.getItem(STORAGE_KEY_THEME)
    const baseTheme = normalizeBaseTheme(rawBase)

    // Migrate legacy storage where a seasonal theme was stuck in STORAGE_KEY_THEME
    if (rawBase && rawBase !== baseTheme) {
      localStorage.setItem(STORAGE_KEY_THEME, baseTheme)
    }

    const unlocked = this.seasonalUnlocked.value
    const activeSeason = getActiveSeason()
    const rawSeasonal = localStorage.getItem(STORAGE_KEY_SEASONAL)
    const savedSeasonal =
      rawSeasonal && isSeasonalTheme(rawSeasonal) ? rawSeasonal : null
    const dismissedSeason = localStorage.getItem(STORAGE_KEY_SEASONAL_DISMISSED)

    if (activeSeason) {
      if (dismissedSeason !== activeSeason.key) {
        return activeSeason.id
      }

      if (unlocked && savedSeasonal) {
        return savedSeasonal
      }

      if (savedSeasonal === activeSeason.id) {
        return savedSeasonal
      }

      return baseTheme
    }

    if (unlocked && savedSeasonal) {
      return savedSeasonal
    }

    if (rawSeasonal) {
      localStorage.removeItem(STORAGE_KEY_SEASONAL)
    }

    return baseTheme
  }

  private async loadThemeDefinition(id: string): Promise<Theme | null> {
    const cached = this.themeCache.get(id)
    if (cached) return cached

    const entry = themeRegistry[id]
    if (!entry) return null

    const loaded = await entry.load()
    this.themeCache.set(id, loaded)
    return loaded
  }

  private async activateTheme(id: string) {
    const token = ++this.loadToken
    const theme = await this.loadThemeDefinition(id)
    if (!theme || token !== this.loadToken) return

    this.state.value.currentTheme = id
    this.state.value.theme = theme
    this.applyTheme()
  }

  public async initializeTheme() {
    if (typeof window === 'undefined' || this.initialized) return
    this.initialized = true

    this.seasonalUnlocked.value =
      localStorage.getItem(STORAGE_KEY_SEASONAL_UNLOCKED) === 'true'
    this.amoledEnabled.value =
      localStorage.getItem(STORAGE_KEY_AMOLED) === 'true'

    const savedMode = localStorage.getItem(
      STORAGE_KEY_MODE
    ) as DisplayMode | null

    if (savedMode) {
      this.state.value.currentMode = savedMode
    } else {
      const prefersDark = window.matchMedia(
        '(prefers-color-scheme: dark)'
      ).matches
      this.state.value.currentMode = prefersDark ? 'dark' : 'light'
    }

    const effectiveTheme = this.resolveEffectiveTheme()
    this.state.value.currentTheme = effectiveTheme

    // Sync DOM classes/data-theme immediately, then hydrate full variables once chunk loads
    this.applyDOMClasses(this.state.value.currentMode)
    document.documentElement.dataset.theme = effectiveTheme

    this.prefersDarkMql?.removeEventListener(
      'change',
      this.handleSystemThemeChange
    )
    this.prefersDarkMql = window.matchMedia('(prefers-color-scheme: dark)')
    this.prefersDarkMql.addEventListener('change', this.handleSystemThemeChange)

    await this.activateTheme(effectiveTheme)
  }

  public applyTheme() {
    if (typeof document === 'undefined') return

    const { currentMode, theme, currentTheme } = this.state.value
    const root = document.documentElement

    this.applyDOMClasses(currentMode)
    root.dataset.theme = currentTheme

    if (!theme) return

    const modeColors = theme.modes[currentMode]
    this.applyCSSVariables(modeColors, theme)
    this.applyBranding(theme)
    this.persistInlineVars()
  }

  public syncBranding() {
    if (typeof document === 'undefined' || !this.state.value.theme) return
    this.applyBranding(this.state.value.theme)
  }

  private applyBranding(theme: Theme) {
    if (typeof document === 'undefined') return

    const themeColor = document.querySelector<HTMLMetaElement>(
      "meta[name='theme-color']"
    )
    if (themeColor) {
      themeColor.content = theme.branding?.themeColor ?? '#7bc5e4'
    }

    const navLogo = document.querySelector<HTMLImageElement>(
      '.VPNavBarTitle .logo'
    )
    const targetNavLogo =
      theme.branding?.navLogo ?? withBase('/fmhy-nav-logo.svg')
    const root = document.documentElement

    if (!navLogo) {
      delete root.dataset.navPending
      return
    }

    if (navLogo.getAttribute('src') === targetNavLogo) {
      delete root.dataset.navPending
      return
    }

    const token = ++this.navLogoToken
    const preloader = new Image()
    preloader.onload = () => {
      if (token !== this.navLogoToken) return
      navLogo.src = targetNavLogo
      delete root.dataset.navPending
    }
    preloader.onerror = () => {
      if (token !== this.navLogoToken) return
      delete root.dataset.navPending
    }
    preloader.src = targetNavLogo
  }

  private persistInlineVars() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return
    const root = document.documentElement
    const vars: Record<string, string> = {}
    for (let i = 0; i < root.style.length; i++) {
      const prop = root.style[i]
      if (prop.startsWith('--vp-')) {
        vars[prop] = root.style.getPropertyValue(prop)
      }
    }
    try {
      localStorage.setItem(STORAGE_KEY_VARS, JSON.stringify(vars))
      const branding = this.state.value.theme?.branding
      localStorage.setItem(
        STORAGE_KEY_VARS_META,
        JSON.stringify({
          theme: this.state.value.currentTheme,
          mode: this.state.value.currentMode,
          amoled: this.amoledEnabled.value,
          navLogo: branding?.navLogo ?? null,
          heroImage: branding?.heroImage ?? null,
          heroUwuImage: branding?.heroUwuImage ?? null
        })
      )
    } catch {
      // localStorage may be unavailable (quota, privacy mode); ignore.
    }
  }

  private applyDOMClasses(mode: DisplayMode) {
    const root = document.documentElement

    const isDark = mode === 'dark'
    const isAmoled = isDark && this.amoledEnabled.value

    if (isDark) {
      if (!root.classList.contains('dark')) root.classList.add('dark')
      if (root.classList.contains('light')) root.classList.remove('light')
    } else {
      if (!root.classList.contains('light')) root.classList.add('light')
      if (root.classList.contains('dark')) root.classList.remove('dark')
    }

    if (isAmoled) {
      if (!root.classList.contains('amoled')) root.classList.add('amoled')
    } else {
      if (root.classList.contains('amoled')) root.classList.remove('amoled')
    }
  }

  private applyCSSVariables(colors: ModeColors, theme: Theme) {
    if (typeof document === 'undefined') return

    const root = document.documentElement

    let bgColor = colors.bg
    let bgAltColor = colors.bgAlt
    let bgElvColor = colors.bgElv

    if (this.state.value.currentMode === 'dark' && this.amoledEnabled.value) {
      bgColor = '#000000'
      bgAltColor = '#000000'
      bgElvColor = '#121212'
    }

    root.style.setProperty('--vp-c-brand-1', colors.brand[1])
    root.style.setProperty('--vp-c-brand-2', colors.brand[2])
    root.style.setProperty('--vp-c-brand-3', colors.brand[3])
    root.style.setProperty('--vp-c-brand-soft', colors.brand.soft)

    root.style.setProperty('--vp-c-bg', bgColor)
    root.style.setProperty('--vp-c-bg-alt', bgAltColor)
    root.style.setProperty('--vp-c-bg-elv', bgElvColor)

    if (colors.text) {
      if (colors.text[1])
        root.style.setProperty('--vp-c-text-1', colors.text[1])
      if (colors.text[2])
        root.style.setProperty('--vp-c-text-2', colors.text[2])
      if (colors.text[3])
        root.style.setProperty('--vp-c-text-3', colors.text[3])
    } else {
      root.style.removeProperty('--vp-c-text-1')
      root.style.removeProperty('--vp-c-text-2')
      root.style.removeProperty('--vp-c-text-3')
    }

    if (colors.borders?.divider) {
      root.style.setProperty('--vp-c-divider', colors.borders.divider)
    } else {
      root.style.removeProperty('--vp-c-divider')
    }
    if (colors.borders?.border) {
      root.style.setProperty('--vp-c-border', colors.borders.border)
    } else {
      root.style.removeProperty('--vp-c-border')
    }
    if (colors.borders?.gutter) {
      root.style.setProperty('--vp-c-gutter', colors.borders.gutter)
    } else {
      root.style.removeProperty('--vp-c-gutter')
    }

    root.style.setProperty('--vp-button-brand-bg', colors.button.brand.bg)
    root.style.setProperty(
      '--vp-button-brand-border',
      colors.button.brand.border
    )
    root.style.setProperty('--vp-button-brand-text', colors.button.brand.text)
    root.style.setProperty(
      '--vp-button-brand-hover-border',
      colors.button.brand.hoverBorder
    )
    root.style.setProperty(
      '--vp-button-brand-hover-text',
      colors.button.brand.hoverText
    )
    root.style.setProperty(
      '--vp-button-brand-hover-bg',
      colors.button.brand.hoverBg
    )
    root.style.setProperty(
      '--vp-button-brand-active-border',
      colors.button.brand.activeBorder
    )
    root.style.setProperty(
      '--vp-button-brand-active-text',
      colors.button.brand.activeText
    )
    root.style.setProperty(
      '--vp-button-brand-active-bg',
      colors.button.brand.activeBg
    )
    root.style.setProperty('--vp-button-alt-bg', colors.button.alt.bg)
    root.style.setProperty('--vp-button-alt-text', colors.button.alt.text)
    root.style.setProperty(
      '--vp-button-alt-hover-bg',
      colors.button.alt.hoverBg
    )
    root.style.setProperty(
      '--vp-button-alt-hover-text',
      colors.button.alt.hoverText
    )

    const blocks = ['info', 'tip', 'warning', 'danger'] as const
    blocks.forEach((block) => {
      const blockColors = colors.customBlock[block]
      root.style.setProperty(`--vp-custom-block-${block}-bg`, blockColors.bg)
      root.style.setProperty(
        `--vp-custom-block-${block}-border`,
        blockColors.border
      )
      root.style.setProperty(
        `--vp-custom-block-${block}-text`,
        blockColors.text
      )
      root.style.setProperty(
        `--vp-custom-block-${block}-text-deep`,
        blockColors.textDeep
      )
    })

    root.style.setProperty('--vp-c-selection-bg', colors.selection.bg)

    if (colors.home) {
      root.style.setProperty(
        '--vp-home-hero-name-color',
        colors.home.heroNameColor
      )
      root.style.setProperty(
        '--vp-home-hero-name-background',
        colors.home.heroNameBackground
      )
      root.style.setProperty(
        '--vp-home-hero-image-background-image',
        colors.home.heroImageBackground
      )
      root.style.setProperty(
        '--vp-home-hero-image-filter',
        colors.home.heroImageFilter
      )
    } else {
      root.style.removeProperty('--vp-home-hero-name-color')
      root.style.removeProperty('--vp-home-hero-name-background')
      root.style.removeProperty('--vp-home-hero-image-background-image')
      root.style.removeProperty('--vp-home-hero-image-filter')
    }

    if (theme.fonts?.body) {
      root.style.setProperty('--vp-font-family-base', theme.fonts.body)
    } else {
      root.style.removeProperty('--vp-font-family-base')
    }
  }

  public async setTheme(name: string) {
    const resolvedId = themeRegistry[name]
      ? name
      : themeRegistry[`color-${name}`]
        ? `color-${name}`
        : DEFAULT_THEME

    const entry = themeRegistry[resolvedId]
    const activeSeason = getActiveSeason()

    if (entry.category === 'seasonal') {
      if (!this.seasonalUnlocked.value && activeSeason?.id !== entry.id) {
        return
      }

      localStorage.setItem(STORAGE_KEY_SEASONAL, entry.id)
      if (activeSeason) {
        if (entry.id === activeSeason.id) {
          localStorage.removeItem(STORAGE_KEY_SEASONAL_DISMISSED)
        } else {
          localStorage.setItem(STORAGE_KEY_SEASONAL_DISMISSED, activeSeason.key)
        }
      }
    } else {
      localStorage.setItem(STORAGE_KEY_THEME, entry.id)
      localStorage.removeItem(STORAGE_KEY_SEASONAL)
      if (activeSeason) {
        localStorage.setItem(STORAGE_KEY_SEASONAL_DISMISSED, activeSeason.key)
      }
    }

    await this.activateTheme(entry.id)
  }

  public setAppearance(mode: DisplayMode, amoled: boolean) {
    this.state.value.currentMode = mode
    this.amoledEnabled.value = amoled
    localStorage.setItem(STORAGE_KEY_MODE, mode)
    localStorage.setItem(STORAGE_KEY_AMOLED, amoled.toString())
    this.applyTheme()
  }

  public async setSeasonalUnlocked(unlocked: boolean) {
    this.seasonalUnlocked.value = unlocked
    localStorage.setItem(STORAGE_KEY_SEASONAL_UNLOCKED, unlocked.toString())

    if (unlocked) {
      console.log(
        '✨ Seasonal themes unlocked! Reverse the color sequence to lock them again.'
      )
    } else {
      console.log('🔒 Seasonal themes locked.')
    }

    if (!unlocked) {
      const current = this.state.value.currentTheme
      const activeSeason = getActiveSeason()
      if (isSeasonalTheme(current) && activeSeason?.id !== current) {
        localStorage.removeItem(STORAGE_KEY_SEASONAL)
        const fallback = this.resolveEffectiveTheme()
        await this.activateTheme(fallback)
      }
    }
  }

  public getAmoledEnabledRef() {
    return this.amoledEnabled
  }

  public getSeasonalUnlockedRef() {
    return this.seasonalUnlocked
  }

  public getState() {
    return this.state
  }
}

let themeHandlerInstance: ThemeHandler | null = null

export function useThemeHandler() {
  if (!themeHandlerInstance) {
    themeHandlerInstance = new ThemeHandler()
  }
  return themeHandlerInstance
}

export function useTheme() {
  const handler = useThemeHandler()
  const state = handler.getState()

  onMounted(() => {
    void handler.initializeTheme().then(() => {
      handler.syncBranding()
    })
  })

  return {
    mode: computed(() => state.value.currentMode),
    themeName: computed(() => state.value.currentTheme),
    branding: computed(() => state.value.theme?.branding ?? null),
    amoledEnabled: handler.getAmoledEnabledRef(),
    seasonalUnlocked: handler.getSeasonalUnlockedRef(),
    setTheme: (themeName: string) => handler.setTheme(themeName),
    setAppearance: (mode: DisplayMode, amoled: boolean) =>
      handler.setAppearance(mode, amoled),
    setSeasonalUnlocked: (unlocked: boolean) =>
      handler.setSeasonalUnlocked(unlocked)
  }
}

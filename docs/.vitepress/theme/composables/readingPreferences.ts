import { ref } from 'vue'
import { preserveScrollAnchor } from './scrollAnchor'

export type TextSize = 'small' | 'standard' | 'large'

const STORAGE_KEY_TEXT = 'fmhy-text-size'
const CLASS_TEXT_SMALL = 'fmhy-text-small'
const CLASS_TEXT_LARGE = 'fmhy-text-large'

const textSize = ref<TextSize>('standard')
let initialized = false

const readStored = (key: string): string | null => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

const writeStored = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value)
  } catch {
    return
  }
}

const parseTextSize = (value: string | null): TextSize =>
  value === 'small' || value === 'large' ? value : 'standard'

const syncRootClasses = () => {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.classList.toggle(CLASS_TEXT_SMALL, textSize.value === 'small')
  root.classList.toggle(CLASS_TEXT_LARGE, textSize.value === 'large')
}

export const initReadingPreferences = () => {
  if (typeof window === 'undefined' || initialized) return
  initialized = true

  textSize.value = parseTextSize(readStored(STORAGE_KEY_TEXT))
  syncRootClasses()
}

export const setTextSize = (size: TextSize) => {
  if (textSize.value === size) return
  preserveScrollAnchor(() => {
    textSize.value = size
    writeStored(STORAGE_KEY_TEXT, size)
    syncRootClasses()
  })
}

export const useReadingPreferences = () => ({
  textSize,
  setTextSize,
  initReadingPreferences
})

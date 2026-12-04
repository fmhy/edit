import { ref } from 'vue'
import { preserveScrollAnchor } from './scrollAnchor'

const STORAGE_KEY_LEFT = 'fmhy-sidebar-left-collapsed'
const STORAGE_KEY_RIGHT = 'fmhy-sidebar-right-collapsed'
const CLASS_LEFT = 'fmhy-left-sidebar-collapsed'
const CLASS_RIGHT = 'fmhy-right-sidebar-collapsed'
const CLASS_READY = 'fmhy-sidebar-ready'

const isLeftCollapsed = ref(false)
const isRightCollapsed = ref(false)
let initialized = false

const readStoredState = (key: string): boolean => {
  try {
    return localStorage.getItem(key) === 'true'
  } catch {
    return false
  }
}

const writeStoredState = (key: string, value: boolean) => {
  try {
    localStorage.setItem(key, value ? 'true' : 'false')
  } catch {
    return
  }
}

const syncRootClasses = () => {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.classList.toggle(CLASS_LEFT, isLeftCollapsed.value)
  root.classList.toggle(CLASS_RIGHT, isRightCollapsed.value)
}

export const initSidebarCollapse = () => {
  if (typeof window === 'undefined' || initialized) return
  initialized = true

  isLeftCollapsed.value = readStoredState(STORAGE_KEY_LEFT)
  isRightCollapsed.value = readStoredState(STORAGE_KEY_RIGHT)
  syncRootClasses()

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.documentElement.classList.add(CLASS_READY)
    })
  })
}

export const setLeftCollapsed = (collapsed: boolean) => {
  if (isLeftCollapsed.value === collapsed) return
  preserveScrollAnchor(() => {
    isLeftCollapsed.value = collapsed
    writeStoredState(STORAGE_KEY_LEFT, collapsed)
    syncRootClasses()
  })
}

export const setRightCollapsed = (collapsed: boolean) => {
  if (isRightCollapsed.value === collapsed) return
  preserveScrollAnchor(() => {
    isRightCollapsed.value = collapsed
    writeStoredState(STORAGE_KEY_RIGHT, collapsed)
    syncRootClasses()
  })
}

export const toggleLeftSidebar = () => {
  setLeftCollapsed(!isLeftCollapsed.value)
}

export const toggleRightSidebar = () => {
  setRightCollapsed(!isRightCollapsed.value)
}

export const useSidebarCollapse = () => ({
  isLeftCollapsed,
  isRightCollapsed,
  setLeftCollapsed,
  setRightCollapsed,
  toggleLeftSidebar,
  toggleRightSidebar,
  initSidebarCollapse
})

<script setup lang="ts">
import { getScrollOffset, useRoute } from 'vitepress'
import VPDocOutlineItem from 'vitepress/dist/client/theme-default/components/VPDocOutlineItem.vue'
import { useLocalNav, useSidebar } from 'vitepress/theme'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useSidebarCollapse } from '../composables/sidebarCollapse'

const route = useRoute()
const { hasAside } = useSidebar()
const { headers, hasLocalNav } = useLocalNav()
const { isRightCollapsed, setRightCollapsed } = useSidebarCollapse()

const dropdownRef = ref<{
  hide: (options?: { skipDelay?: boolean }) => void
} | null>(null)
const shown = ref(false)
const popoverBodyRef = ref<HTMLElement | null>(null)

const isVisible = computed(
  () => hasAside.value && hasLocalNav.value && isRightCollapsed.value
)

const closePopover = () => {
  dropdownRef.value?.hide({ skipDelay: true })
  shown.value = false
}

const moveToSidebar = () => {
  closePopover()
  setRightCollapsed(false)
}

const syncActiveOutlineLink = async () => {
  await nextTick()
  const body = popoverBodyRef.value
  if (!body || !shown.value) return

  const anchors = Array.from(
    document.querySelectorAll<HTMLElement>('.VPDoc h2, .VPDoc h3, .VPDoc h4')
  )
  let activeId = ''
  for (const anchor of anchors) {
    if (anchor.getBoundingClientRect().top <= getScrollOffset() + 4) {
      activeId = anchor.id
    } else {
      break
    }
  }

  let activeEl: HTMLElement | null = null
  body.querySelectorAll<HTMLElement>('.outline-link').forEach((link) => {
    const isMatch = !!activeId && link.getAttribute('href') === `#${activeId}`
    link.classList.toggle('active', isMatch)
    if (isMatch) activeEl = link
  })

  requestAnimationFrame(() => {
    const container = popoverBodyRef.value
    if (!activeEl || !container) return
    const containerRect = container.getBoundingClientRect()
    const elRect = activeEl.getBoundingClientRect()
    const pad = 8
    if (elRect.top < containerRect.top + pad) {
      container.scrollTop += elRect.top - containerRect.top - pad
    } else if (elRect.bottom > containerRect.bottom - pad) {
      container.scrollTop += elRect.bottom - containerRect.bottom + pad
    }
  })
}

const onBodyClick = (event: MouseEvent) => {
  const target = event.target as HTMLElement | null
  if (target?.closest('.outline-link')) {
    nextTick(closePopover)
  }
}

const scrollToTop = () => {
  closePopover()
  window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
}

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && shown.value) {
    closePopover()
  }
}

watch(
  () => route.path,
  () => closePopover()
)

watch(isVisible, (visible) => {
  if (!visible) closePopover()
})

watch([shown, popoverBodyRef], ([isOpen, body]) => {
  if (isOpen && body) {
    void syncActiveOutlineLink()
  }
})

let mediaQuery: MediaQueryList | null = null
const handleMediaChange = () => {
  closePopover()
}

onMounted(() => {
  mediaQuery = window.matchMedia('(min-width: 1280px)')
  mediaQuery.addEventListener('change', handleMediaChange)
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  mediaQuery?.removeEventListener('change', handleMediaChange)
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div v-if="isVisible" class="sidebar-toggle-wrap sidebar-toggle-right">
    <VDropdown
      ref="dropdownRef"
      v-model:shown="shown"
      class="sidebar-dropdown"
      theme="theme-selector"
      :distance="12"
      placement="bottom-end"
      :triggers="['click']"
      :popper-triggers="[]"
      :auto-hide="true"
    >
      <button
        v-tooltip="{
          content: 'On this page',
          placement: 'bottom',
          distance: 10,
          disabled: shown
        }"
        type="button"
        class="sidebar-toggle"
        :class="{ active: shown }"
        aria-label="Open page outline"
        :aria-expanded="shown"
      >
        <ClientOnly>
          <div class="i-lucide:list text-lg" aria-hidden="true" />
        </ClientOnly>
      </button>

      <template #popper>
        <div class="sidebar-popover">
          <div class="sidebar-popover-header">
            <span class="sidebar-popover-title">On this page</span>
            <button
              type="button"
              class="sidebar-pin-btn"
              @click="moveToSidebar"
            >
              Move to sidebar
            </button>
          </div>

          <div
            ref="popoverBodyRef"
            class="sidebar-popover-body"
            @click="onBodyClick"
          >
            <button
              type="button"
              class="sidebar-popover-top"
              @click="scrollToTop"
            >
              Return to top
            </button>
            <VPDocOutlineItem :headers="headers" :root="true" />
          </div>
        </div>
      </template>
    </VDropdown>
  </div>
</template>

<style lang="scss" scoped>
.sidebar-toggle-wrap {
  display: none;
  align-items: center;
  height: 100%;
}

.sidebar-dropdown {
  display: flex;
  align-items: center;
  height: 100%;
}

@media (min-width: 1280px) {
  .sidebar-toggle-right {
    display: flex;
    margin-left: 16px;

    &::before {
      content: '';
      width: 1px;
      height: 24px;
      margin-right: 8px;
      background-color: var(--vp-c-divider);
    }
  }
}

.sidebar-toggle {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 36px;
  height: 36px;
  color: var(--vp-c-text-2);
  background: transparent;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition:
    color 0.25s,
    background-color 0.25s;

  &:hover,
  &.active {
    color: var(--vp-c-text-1);
    background: var(--vp-c-default-soft);
  }

  &:focus-visible {
    outline: 2px solid var(--vp-c-brand-1);
    outline-offset: 2px;
  }
}

.sidebar-popover {
  display: flex;
  flex-direction: column;
  width: 280px;
  max-width: calc(100vw - 32px);
  max-height: min(75vh, calc(100vh - var(--vp-nav-height) - 48px));
}

.sidebar-popover-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 8px 8px;
  border-bottom: 1px solid var(--vp-c-divider);
}

.sidebar-popover-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.sidebar-pin-btn {
  padding: 2px 8px;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--vp-c-text-2);
  background: var(--vp-c-default-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  cursor: pointer;
  transition:
    color 0.2s,
    border-color 0.2s,
    background-color 0.2s;

  &:hover {
    color: var(--vp-c-text-1);
    border-color: var(--vp-c-brand-1);
  }

  &:focus-visible {
    outline: 2px solid var(--vp-c-brand-1);
    outline-offset: 2px;
  }
}

.sidebar-popover-body {
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 8px 10px 10px;
}

.sidebar-popover-top {
  display: block;
  width: 100%;
  padding: 4px 8px;
  margin-bottom: 4px;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  color: var(--vp-c-brand-1);
  background: transparent;
  border: none;
  border-radius: 6px;
  cursor: pointer;

  &:hover {
    background: var(--fmhy-c-accent-subtle);
  }
}
</style>

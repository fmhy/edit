<script setup lang="ts">
import type { DefaultTheme } from 'vitepress'
import { useRoute, withBase } from 'vitepress'
import { useSidebar } from 'vitepress/theme'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useSidebarCollapse } from '../composables/sidebarCollapse'

interface RailItem {
  iconClass: string
  label: string
  link: string
  external: boolean
}

const route = useRoute()
const { hasSidebar, sidebarGroups } = useSidebar()
const { setLeftCollapsed } = useSidebarCollapse()

const currentHash = ref('')
const isStarredOnly = ref(false)
const isIndexesOnly = ref(false)

const extractIconAndLabel = (html: string) => {
  const match = html.match(/class="([^"]+)"/)
  const iconClass = match ? match[1] : ''
  const label = html.replace(/<[^>]*>/g, '').trim()
  return { iconClass, label }
}

const isExternalUrl = (link: string) => /^(?:[a-z]+:)?\/\//i.test(link)

const toRailItem = (item: DefaultTheme.SidebarItem): RailItem | null => {
  if (!item?.text || !item?.link) return null
  const { iconClass, label } = extractIconAndLabel(item.text)
  if (!iconClass || !label) return null
  return {
    iconClass,
    label,
    link: item.link,
    external: isExternalUrl(item.link)
  }
}

const railSections = computed(() => {
  const sections: RailItem[][] = []
  let standalone: RailItem[] = []

  const flushStandalone = () => {
    if (standalone.length > 0) {
      sections.push(standalone)
      standalone = []
    }
  }

  for (const group of sidebarGroups.value) {
    if (group.items && group.items.length > 0) {
      flushStandalone()
      const items = group.items
        .map(toRailItem)
        .filter((item): item is RailItem => item !== null)
      if (items.length > 0) sections.push(items)
    } else {
      const item = toRailItem(group)
      if (item) standalone.push(item)
    }
  }

  flushStandalone()
  return sections
})

const normalizePath = (path: string) =>
  path
    .replace(/\.html$/, '')
    .replace(/\/index$/, '')
    .replace(/\/$/, '')
    .toLowerCase() || '/'

const isItemActive = (item: RailItem) => {
  if (item.external) return false
  const [rawPath, rawHash] = item.link.split('#')
  const currentPath = normalizePath(route.path)
  const targetPath = normalizePath(withBase(rawPath || '/'))
  if (currentPath !== targetPath) return false
  if (rawHash) return currentHash.value === `#${rawHash}`
  return true
}

const syncDocToggles = () => {
  const root = document.documentElement
  isStarredOnly.value = root.classList.contains('starred-only')
  isIndexesOnly.value = root.classList.contains('indexes-only')
}

const syncHash = () => {
  currentHash.value = window.location.hash
}

watch(
  () => route.path,
  () => {
    void nextTick(syncHash)
  }
)

let observer: MutationObserver | undefined

onMounted(() => {
  syncDocToggles()
  syncHash()
  window.addEventListener('hashchange', syncHash)
  observer = new MutationObserver(syncDocToggles)
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class']
  })
})

onBeforeUnmount(() => {
  window.removeEventListener('hashchange', syncHash)
  observer?.disconnect()
})

const toggleStarred = () => {
  const next = !isStarredOnly.value
  document.documentElement.classList.toggle('starred-only', next)
  isStarredOnly.value = next
}

const toggleIndexes = () => {
  const next = !isIndexesOnly.value
  document.documentElement.classList.toggle('indexes-only', next)
  isIndexesOnly.value = next
}
</script>

<template>
  <div v-if="hasSidebar" class="sidebar-emoji-rail">
    <button
      v-tooltip="{
        content: 'Expand sidebar',
        placement: 'right',
        distance: 10
      }"
      type="button"
      class="rail-btn"
      aria-label="Expand sidebar"
      @click="setLeftCollapsed(false)"
    >
      <span class="i-lucide:panel-left-open rail-icon" aria-hidden="true" />
    </button>

    <div class="rail-divider" aria-hidden="true" />

    <template v-for="(section, idx) in railSections" :key="idx">
      <div v-if="idx > 0" class="rail-divider" aria-hidden="true" />
      <div class="rail-group">
        <a
          v-for="item in section"
          :key="item.link + item.label"
          v-tooltip="{
            content: item.label,
            placement: 'right',
            distance: 10
          }"
          class="rail-item"
          :class="{ active: isItemActive(item) }"
          :href="item.external ? item.link : withBase(item.link)"
          :target="item.external ? '_blank' : undefined"
          :rel="item.external ? 'noreferrer' : undefined"
          :aria-label="item.label"
        >
          <span :class="[item.iconClass, 'rail-icon']" aria-hidden="true" />
        </a>
      </div>
    </template>

    <div class="rail-divider" aria-hidden="true" />

    <div class="rail-group">
      <button
        v-tooltip="{
          content: 'Toggle Starred',
          placement: 'right',
          distance: 10
        }"
        type="button"
        class="rail-btn"
        :class="{ active: isStarredOnly }"
        :aria-pressed="isStarredOnly"
        aria-label="Toggle Starred"
        @click="toggleStarred"
      >
        <span class="i-twemoji-star rail-icon" aria-hidden="true" />
      </button>

      <button
        v-tooltip="{
          content: 'Toggle Indexes',
          placement: 'right',
          distance: 10
        }"
        type="button"
        class="rail-btn"
        :class="{ active: isIndexesOnly }"
        :aria-pressed="isIndexesOnly"
        aria-label="Toggle Indexes"
        @click="toggleIndexes"
      >
        <span
          class="i-twemoji-globe-with-meridians rail-icon"
          aria-hidden="true"
        />
      </button>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.sidebar-emoji-rail {
  display: none;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  width: 100%;
}

.rail-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  width: 100%;
}

.rail-divider {
  width: 28px;
  height: 1px;
  margin: 2px 0;
  background-color: var(--vp-c-divider);
}

.rail-item,
.rail-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  padding: 0;
  color: var(--vp-c-text-2);
  background: transparent;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  text-decoration: none;
  transition:
    background-color 0.2s,
    color 0.2s;

  &:hover {
    color: var(--vp-c-text-1);
    background: var(--fmhy-c-accent-subtle);
  }

  &.active {
    color: var(--vp-c-brand-1);
    background: var(--fmhy-c-accent-muted);
    box-shadow: inset 2px 0 0 var(--vp-c-brand-1);
  }

  &:focus-visible {
    outline: 2px solid var(--vp-c-brand-1);
    outline-offset: 2px;
  }
}

.rail-icon {
  font-size: 19px;
  line-height: 1;
}
</style>

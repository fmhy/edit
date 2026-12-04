<script setup lang="ts">
import { useLocalNav, useSidebar } from 'vitepress/theme'
import { computed } from 'vue'
import { useSidebarCollapse } from '../composables/sidebarCollapse'

const props = defineProps<{
  side: 'left' | 'right'
}>()

const { hasSidebar, hasAside } = useSidebar()
const { hasLocalNav } = useLocalNav()
const { setLeftCollapsed, setRightCollapsed } = useSidebarCollapse()

const isVisible = computed(() =>
  props.side === 'left' ? hasSidebar.value : hasAside.value && hasLocalNav.value
)

const onHide = () => {
  if (props.side === 'left') {
    setLeftCollapsed(true)
  } else {
    setRightCollapsed(true)
  }
}
</script>

<template>
  <div
    v-if="isVisible"
    class="sidebar-pin-header"
    :class="
      side === 'left' ? 'sidebar-pin-header-left' : 'sidebar-pin-header-right'
    "
  >
    <span v-if="side === 'left'" class="sidebar-pin-title">Navigation</span>
    <button
      type="button"
      class="sidebar-pin-btn"
      :aria-label="side === 'left' ? 'Collapse sidebar' : 'Hide outline'"
      @click="onHide"
    >
      <span
        v-if="side === 'left'"
        class="i-lucide:panel-left-close text-sm"
        aria-hidden="true"
      />
      <span>{{ side === 'left' ? 'Collapse' : 'Hide' }}</span>
    </button>
  </div>
</template>

<style lang="scss" scoped>
.sidebar-pin-header {
  display: none;
}

@media (min-width: 960px) {
  .sidebar-pin-header-left {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    width: calc(var(--vp-sidebar-width) - 64px);
    padding: 12px 0 10px;
    margin-bottom: 6px;
    border-bottom: 1px solid var(--vp-c-divider);
  }
}

@media (min-width: 1280px) {
  .sidebar-pin-header-right {
    display: flex;
    align-items: center;
    position: absolute;
    top: 4px;
    right: 0;
    z-index: 2;
  }
}

.sidebar-pin-title {
  font-size: 12px;
  font-weight: 600;
  line-height: 20px;
  color: var(--vp-c-text-2);
}

.sidebar-pin-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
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
</style>

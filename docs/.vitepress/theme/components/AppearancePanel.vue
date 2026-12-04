<script setup lang="ts">
import type { TextSize } from '../composables/readingPreferences'
import type { DisplayMode } from '../themes/types'
import { useData } from 'vitepress'
import { useReadingPreferences } from '../composables/readingPreferences'
import { useTheme } from '../themes/themeHandler'
import { revealThemeChange } from '../themes/themeTransition'
import ColorPicker from './ColorPicker.vue'

const props = withDefaults(defineProps<{ closeOnSelect?: boolean }>(), {
  closeOnSelect: false
})

const emit = defineEmits<{ requestClose: [] }>()

const { mode, amoledEnabled, setAppearance } = useTheme()
const { textSize, setTextSize } = useReadingPreferences()
const { isDark } = useData()

const textChoices: Array<{ value: TextSize; label: string }> = [
  { value: 'small', label: 'Small' },
  { value: 'standard', label: 'Standard' },
  { value: 'large', label: 'Large' }
]

const selectTextSize = (size: TextSize, event: MouseEvent) => {
  event.stopPropagation()
  setTextSize(size)
}

interface ModeChoice {
  mode: DisplayMode
  label: string
  icon: string
  isAmoled?: boolean
}

const modeChoices: ModeChoice[] = [
  { mode: 'light', label: 'Light', icon: 'i-ph-sun-duotone' },
  { mode: 'dark', label: 'Dark', icon: 'i-ph-moon-duotone' },
  {
    mode: 'dark',
    label: 'AMOLED',
    icon: 'i-ph-moon-stars-duotone',
    isAmoled: true
  }
]

const isActiveChoice = (choice: ModeChoice) => {
  if (choice.isAmoled) {
    return mode.value === 'dark' && amoledEnabled.value
  }

  return choice.mode === mode.value && !choice.isAmoled && !amoledEnabled.value
}

const requestClose = () => {
  if (props.closeOnSelect) emit('requestClose')
}

const selectMode = async (choice: ModeChoice, event: MouseEvent) => {
  event.stopPropagation()
  requestClose()

  if (isActiveChoice(choice)) return

  await revealThemeChange(event, choice.mode === 'dark', () => {
    setAppearance(choice.mode, Boolean(choice.isAmoled))
    isDark.value = choice.mode === 'dark'
  })

  requestClose()
}
</script>

<template>
  <div class="appearance-panel">
    <div class="appearance-panel-title">Appearance</div>
    <div role="group" aria-label="Display mode">
      <button
        v-for="choice in modeChoices"
        :key="choice.label"
        type="button"
        class="appearance-panel-item"
        :class="{ active: isActiveChoice(choice) }"
        :aria-pressed="isActiveChoice(choice)"
        @click="selectMode(choice, $event)"
      >
        <div :class="[choice.icon, 'text-lg']" aria-hidden="true" />
        <span>{{ choice.label }}</span>
        <div
          v-if="isActiveChoice(choice)"
          class="i-ph-check text-base ml-auto"
          aria-hidden="true"
        />
      </button>
    </div>

    <div class="appearance-panel-divider" />

    <div class="appearance-panel-section">
      <div class="appearance-panel-title">Text</div>
      <div class="appearance-segmented" role="group" aria-label="Text size">
        <button
          v-for="choice in textChoices"
          :key="choice.value"
          type="button"
          class="appearance-segment"
          :class="{ active: textSize === choice.value }"
          :aria-pressed="textSize === choice.value"
          @click="selectTextSize(choice.value, $event)"
        >
          {{ choice.label }}
        </button>
      </div>
    </div>

    <div class="appearance-panel-divider" />

    <div class="appearance-panel-colors">
      <ColorPicker compact @select="requestClose" />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.appearance-panel {
  --appearance-panel-content-width: 180px;
  --appearance-panel-inline-padding: 8px;
  --appearance-panel-accent-subtle: color-mix(
    in srgb,
    var(--vp-c-brand-1) 7%,
    var(--vp-c-bg)
  );

  width: 100%;
  min-width: var(--appearance-panel-content-width);
}

.appearance-panel-title {
  padding: 6px var(--appearance-panel-inline-padding) 4px;
  color: var(--vp-c-text-3);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.appearance-panel-item {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 8px 12px;
  color: var(--vp-c-text-1);
  font-size: 14px;
  text-align: left;
  background: transparent;
  border: 0;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 0.2s;

  &:hover {
    background: var(--appearance-panel-accent-subtle);
  }

  &.active {
    color: var(--vp-c-brand-1);
    font-weight: 500;
  }

  span {
    flex: 1;
  }
}

.appearance-panel-divider {
  height: 1px;
  margin: 6px 0;
  background: var(--vp-c-divider);
}

.appearance-panel-colors {
  padding: 4px var(--appearance-panel-inline-padding) 6px;
}

.appearance-panel-section {
  padding: 2px var(--appearance-panel-inline-padding) 6px;
}

.appearance-segmented {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  gap: 2px;
  padding: 2px;
  background: var(--vp-c-default-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
}

.appearance-segment {
  padding: 4px 6px;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--vp-c-text-2);
  background: transparent;
  border: 0;
  border-radius: 6px;
  cursor: pointer;
  transition:
    color 0.2s,
    background-color 0.2s;

  &:hover {
    color: var(--vp-c-text-1);
  }

  &.active {
    color: var(--vp-c-brand-1);
    font-weight: 600;
    background: var(--vp-c-bg);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
  }

  &:focus-visible {
    outline: 2px solid var(--vp-c-brand-1);
    outline-offset: 1px;
  }
}
</style>

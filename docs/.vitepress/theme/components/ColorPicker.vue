<script setup lang="ts">
import type { ColorNames } from '../themes/colors'
import type { ThemeEntry } from '../themes/types'
import { computed, ref } from 'vue'
import { normalizeColorName } from '../themes/colors'
import {
  presetThemeEntries,
  seasonalThemeEntries,
  themeRegistry
} from '../themes/registry'
import { getActiveSeason } from '../themes/seasons'
import { useTheme } from '../themes/themeHandler'
import { colors } from '../utils/colors'

withDefaults(defineProps<{ compact?: boolean }>(), {
  compact: false
})

const emit = defineEmits<{
  select: [themeName: string]
}>()

const { setTheme, mode, themeName, seasonalUnlocked, setSeasonalUnlocked } =
  useTheme()

const colorOptions = Object.keys(colors).filter(
  (key) => typeof colors[key as keyof typeof colors] === 'object'
) as Array<ColorNames>

const reverseColorOptions = [...colorOptions].reverse()
const unlockStep = ref(0)
const lockStep = ref(0)

const resetSequence = () => {
  unlockStep.value = 0
  lockStep.value = 0
}

const handleColorSequence = (color: ColorNames) => {
  if (!seasonalUnlocked.value) {
    lockStep.value = 0
    if (color === colorOptions[unlockStep.value]) {
      unlockStep.value += 1
      if (unlockStep.value === colorOptions.length) {
        unlockStep.value = 0
        void setSeasonalUnlocked(true)
      }
    } else {
      unlockStep.value = color === colorOptions[0] ? 1 : 0
    }
    return
  }

  unlockStep.value = 0
  if (color === reverseColorOptions[lockStep.value]) {
    lockStep.value += 1
    if (lockStep.value === reverseColorOptions.length) {
      lockStep.value = 0
      void setSeasonalUnlocked(false)
    }
  } else {
    lockStep.value = color === reverseColorOptions[0] ? 1 : 0
  }
}

const selectColorTheme = (color: ColorNames) => {
  handleColorSequence(color)
  const id = `color-${color}`
  void setTheme(id)
  emit('select', id)
}

const selectTheme = (name: string) => {
  resetSequence()
  void setTheme(name)
  emit('select', name)
}

const visibleSeasonalThemes = computed(() => {
  if (seasonalUnlocked.value) {
    return seasonalThemeEntries
  }
  const activeSeason = getActiveSeason()
  if (!activeSeason) return []
  return seasonalThemeEntries.filter((entry) => entry.id === activeSeason.id)
})

const getThemePreviewStyle = (entry: ThemeEntry) => {
  const { preview } = entry
  if (preview.type === 'image') {
    return {
      backgroundColor: preview.bg,
      backgroundImage: `url(${preview.src})`,
      backgroundSize: preview.scale
        ? `${Math.round(preview.scale * 100)}%`
        : 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat'
    }
  }

  if (preview.type === 'gradient') {
    const [start, end] = preview[mode.value ?? 'light']
    return {
      background: `linear-gradient(135deg, ${start} 0%, ${end} 100%)`
    }
  }

  return { background: preview.value }
}

const getPreviewIcon = (entry: ThemeEntry) =>
  'icon' in entry.preview ? entry.preview.icon : undefined

const hasCheckScrim = (entry: ThemeEntry) =>
  entry.preview.type === 'image' ||
  Boolean(getPreviewIcon(entry)) ||
  ('scrim' in entry.preview && Boolean(entry.preview.scrim))

const hasSwatchBorder = (entry: ThemeEntry) =>
  'border' in entry.preview && Boolean(entry.preview.border)

const isPixelatedSwatch = (entry: ThemeEntry) =>
  'pixelated' in entry.preview && Boolean(entry.preview.pixelated)

const isPixelSquircle = (entry: ThemeEntry) =>
  'shape' in entry.preview && entry.preview.shape === 'pixel-squircle'

const isColorActive = (color: string) => themeName.value === `color-${color}`
const isThemeActive = (id: string) => themeName.value === id
</script>

<template>
  <div class="color-picker-container">
    <div v-if="visibleSeasonalThemes.length > 0" class="mb-3">
      <div
        class="text-[11px] font-semibold text-[var(--vp-c-text-3)] uppercase tracking-wider mb-2"
      >
        Seasonal Themes
      </div>
      <div
        class="flex flex-wrap"
        :class="compact ? 'gap-2' : 'gap-2.5'"
        role="group"
        aria-label="Seasonal Themes"
      >
        <div v-for="entry in visibleSeasonalThemes" :key="entry.id">
          <button
            type="button"
            :class="[
              'relative inline-flex items-center justify-center rounded-full cursor-pointer transition-all duration-200 w-7 h-7',
              isThemeActive(entry.id)
                ? compact
                  ? 'ring-2 ring-[var(--vp-c-brand-1)] ring-offset-1 ring-offset-[var(--appearance-panel-surface,var(--vp-c-bg-elv))]'
                  : 'scale-110 ring-2 ring-[var(--vp-c-brand-1)] ring-offset-2 ring-offset-[var(--vp-c-bg-elv)] shadow-sm'
                : 'hover:scale-110 opacity-90 hover:opacity-100'
            ]"
            :title="themeRegistry[entry.id].displayName"
            :aria-label="themeRegistry[entry.id].displayName"
            :aria-pressed="isThemeActive(entry.id)"
            @click="selectTheme(entry.id)"
          >
            <span
              class="relative inline-flex items-center justify-center w-full h-full rounded-full overflow-hidden shadow-inner"
              :style="getThemePreviewStyle(entry)"
            >
              <img
                v-if="getPreviewIcon(entry)"
                :src="getPreviewIcon(entry)"
                alt=""
                aria-hidden="true"
                :class="[
                  'object-contain pointer-events-none select-none',
                  isPixelatedSwatch(entry)
                    ? 'w-[74%] h-[74%] [image-rendering:pixelated]'
                    : 'w-[64%] h-[64%] drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]'
                ]"
              />
              <span
                v-if="isThemeActive(entry.id)"
                :class="[
                  'absolute inset-0 inline-flex items-center justify-center rounded-full',
                  hasCheckScrim(entry) ? 'bg-black/35' : ''
                ]"
              >
                <span
                  class="i-ph-check text-white text-[12px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
                />
              </span>
            </span>
          </button>
        </div>
      </div>
    </div>

    <div class="mb-3">
      <div
        class="text-[11px] font-semibold text-[var(--vp-c-text-3)] uppercase tracking-wider mb-2"
      >
        Color Themes
      </div>
      <div
        class="flex flex-wrap"
        :class="compact ? 'gap-1.5' : 'gap-2'"
        role="group"
        aria-label="Color Themes"
      >
        <div v-for="color in colorOptions" :key="color">
          <button
            type="button"
            :class="[
              'relative inline-flex items-center justify-center rounded-full cursor-pointer transition-all duration-200',
              compact ? 'w-5.5 h-5.5' : 'w-6 h-6',
              isColorActive(color)
                ? compact
                  ? 'ring-2 ring-[var(--vp-c-brand-1)] ring-offset-1 ring-offset-[var(--appearance-panel-surface,var(--vp-c-bg-elv))]'
                  : 'scale-110 ring-2 ring-[var(--vp-c-brand-1)] ring-offset-2 ring-offset-[var(--vp-c-bg-elv)] shadow-sm'
                : 'hover:scale-110 opacity-85 hover:opacity-100'
            ]"
            :title="normalizeColorName(color)"
            :aria-label="normalizeColorName(color)"
            :aria-pressed="isColorActive(color)"
            @click="selectColorTheme(color)"
          >
            <span
              class="relative inline-flex items-center justify-center w-full h-full rounded-full shadow-inner"
              :style="{
                backgroundColor: colors[color][500]
              }"
            >
              <span
                v-if="isColorActive(color)"
                :class="[
                  'i-ph-check text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]',
                  compact ? 'text-[10px]' : 'text-[11px]'
                ]"
              />
            </span>
          </button>
        </div>
      </div>
    </div>

    <div>
      <div
        class="text-[11px] font-semibold text-[var(--vp-c-text-3)] uppercase tracking-wider mb-2"
      >
        Theme Presets
      </div>
      <div
        class="flex flex-wrap"
        :class="compact ? 'gap-1.5' : 'gap-2'"
        role="group"
        aria-label="Theme Presets"
      >
        <div v-for="entry in presetThemeEntries" :key="entry.id">
          <button
            type="button"
            :class="[
              'relative inline-flex items-center justify-center cursor-pointer transition-all duration-200',
              isPixelSquircle(entry) ? 'rounded-[4px]' : 'rounded-full',
              compact ? 'w-[25px] h-[25px]' : 'w-[26px] h-[26px]',
              isThemeActive(entry.id)
                ? compact
                  ? 'ring-2 ring-[var(--vp-c-brand-1)] ring-offset-1 ring-offset-[var(--appearance-panel-surface,var(--vp-c-bg-elv))]'
                  : 'scale-110 ring-2 ring-[var(--vp-c-brand-1)] ring-offset-2 ring-offset-[var(--vp-c-bg-elv)] shadow-sm'
                : 'hover:scale-110 opacity-85 hover:opacity-100'
            ]"
            :title="themeRegistry[entry.id].displayName"
            :aria-label="themeRegistry[entry.id].displayName"
            :aria-pressed="isThemeActive(entry.id)"
            @click="selectTheme(entry.id)"
          >
            <span
              :class="[
                'relative inline-flex items-center justify-center w-full h-full overflow-hidden shadow-inner',
                isPixelSquircle(entry)
                  ? 'swatch-pixel-squircle'
                  : 'rounded-full',
                hasSwatchBorder(entry) && !isPixelSquircle(entry)
                  ? 'ring-1 ring-inset ring-[color-mix(in_srgb,var(--vp-c-text-1)_20%,transparent)]'
                  : ''
              ]"
              :style="getThemePreviewStyle(entry)"
            >
              <img
                v-if="getPreviewIcon(entry)"
                :src="getPreviewIcon(entry)"
                alt=""
                aria-hidden="true"
                :class="[
                  'object-contain pointer-events-none select-none',
                  isPixelatedSwatch(entry)
                    ? 'w-[78%] h-[78%] [image-rendering:pixelated]'
                    : 'w-[64%] h-[64%] drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]'
                ]"
              />
              <span
                v-if="isThemeActive(entry.id)"
                :class="[
                  'absolute inset-0 inline-flex items-center justify-center',
                  isPixelSquircle(entry)
                    ? 'swatch-pixel-squircle'
                    : 'rounded-full',
                  hasCheckScrim(entry) ? 'bg-black/35' : ''
                ]"
              >
                <span
                  :class="[
                    'i-ph-check text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]',
                    compact ? 'text-[10px]' : 'text-[11px]'
                  ]"
                />
              </span>
            </span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.swatch-pixel-squircle {
  border-radius: 0;
  clip-path: polygon(
    10% 0%,
    90% 0%,
    90% 10%,
    100% 10%,
    100% 90%,
    90% 90%,
    90% 100%,
    10% 100%,
    10% 90%,
    0% 90%,
    0% 10%,
    10% 10%
  );
}
</style>

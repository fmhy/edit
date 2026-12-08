<script lang="ts">
// Module scope so a remembered choice survives the sidebar being unmounted on
// layouts without it (home, startpage) or any other remount. A reload starts a
// fresh module instance, so nothing is persisted across reloads.
let rememberedOn = false
</script>

<script setup lang="ts">
import { useData, useRoute } from 'vitepress'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { isFilterExcludedPage } from '../utils/filterExcludedPages'
import { isLeavingFilterExcludedPage } from '../utils/filterRouteTransitions'
import Switch from './Switch.vue'

const route = useRoute()
const { site } = useData()
const isOn = ref(false)
const isFilterExcluded = computed(() =>
  isFilterExcludedPage(route.path, site.value.base)
)

let isInternalChange = false

const syncState = () => {
  // Removing a class that is already absent still rewrites the class attribute
  // in Chromium, which retriggers this observer and loops forever.
  if (isInternalChange) {
    isInternalChange = false
    return
  }

  if (isFilterExcluded.value) {
    if (document.documentElement.classList.contains('indexes-only')) {
      isInternalChange = true
      document.documentElement.classList.remove('indexes-only')
    }
    isOn.value = false
    return
  }

  isOn.value = document.documentElement.classList.contains('indexes-only')
  rememberedOn = isOn.value
}

let observer: MutationObserver | undefined

onMounted(() =>
  (observer = new MutationObserver(syncState)).observe(
    document.documentElement,
    {
      attributes: true,
      attributeFilter: ['class']
    }
  )
)

onMounted(syncState)

const handleRouteChange = (previousPath?: string | null) => {
  const base = site.value.base
  const root = document.documentElement
  const cls = 'indexes-only'
  const currentlyExcluded = isFilterExcludedPage(route.path, base)

  if (currentlyExcluded) {
    if (root.classList.contains(cls)) {
      isInternalChange = true
      root.classList.remove(cls)
    }
    isOn.value = false
    return
  }

  if (isLeavingFilterExcludedPage(route.path, previousPath, base)) {
    if (rememberedOn && !root.classList.contains(cls)) {
      isInternalChange = true
      root.classList.add(cls)
    }
    isOn.value = root.classList.contains(cls)
    rememberedOn = isOn.value
    return
  }

  syncState()
}

watch(
  () => route.path,
  (_path, previousPath) => handleRouteChange(previousPath)
)

onBeforeUnmount(() => observer?.disconnect())

const toggleIndexes = (value: boolean) => {
  if (isFilterExcluded.value) {
    isOn.value = false
    return
  }

  const root = document.documentElement
  root.classList.toggle('indexes-only', value)
  isOn.value = value
  rememberedOn = value
}
</script>

<template>
  <Switch
    v-model="isOn"
    :disabled="isFilterExcluded"
    @update:model-value="toggleIndexes"
  />
</template>

<style>
.indexes-only:not(.starred-only) .vp-doc li:not(.index) {
  display: none;
}

.starred-only.indexes-only .vp-doc li:not(.starred):not(.index) {
  display: none;
}
</style>

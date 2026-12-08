<script setup lang="ts">
import { useData, useRoute } from 'vitepress'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { isFilterExcludedPage } from '../utils/filterExcludedPages'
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

watch(() => route.path, syncState)

onBeforeUnmount(() => observer?.disconnect())

const toggleIndexes = (value: boolean) => {
  if (isFilterExcluded.value) {
    isOn.value = false
    return
  }

  const root = document.documentElement
  root.classList.toggle('indexes-only', value)
  isOn.value = value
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

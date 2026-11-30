<script setup lang="ts">
import type { AuditReport } from '../themes/contrastAudit'
import type { SurfaceTone, ThemeSpec } from '../themes/themeBuilder'
import { computed, onMounted, ref, watch } from 'vue'
import { auditTheme, summarize } from '../themes/contrastAudit'
import { sanitizeCustomCss } from '../themes/cssSanitizer'
import {
  clearCustomTheme,
  COMMIT_BLOCKED_MESSAGE,
  commitCustomTheme,
  loadCustomCss
} from '../themes/customTheme'
import {
  buildThemeFromSpec,
  FONT_OPTIONS,
  SURFACE_OPTIONS
} from '../themes/themeBuilder'
import { useTheme } from '../themes/themeHandler'

const emit = defineEmits<{ requestClose: [] }>()

const { applyCustomTheme, getCustomSpec, setTheme, themeName } = useTheme()

const accent = ref('#7bc5e4')
const surface = ref<SurfaceTone>('neutral')
const font = ref<string | null>(null)
const css = ref('')
const open = ref(false)
const notice = ref('')

// The panel is server-rendered inside the compact picker, so storage cannot be
// read during setup: the server and the first client render would disagree.
// Hydrate after mount instead, which restores a saved recipe (and the saved
// stylesheet, so nobody overwrites CSS they did not mean to touch) without
// touching the markup contract.

const spec = computed<ThemeSpec>(() => ({
  accent: accent.value,
  font: font.value,
  surface: surface.value
}))

const theme = computed(() => buildThemeFromSpec(spec.value))
const lightReport = computed(() => auditTheme(theme.value, 'light'))
const darkReport = computed(() => auditTheme(theme.value, 'dark'))
const sanitized = computed(() => sanitizeCustomCss(css.value))

/** Both modes must clear AA for text, and the CSS must be structurally sound. */
const blocked = computed(() => {
  if (!lightReport.value.pass) return 'light'
  if (!darkReport.value.pass) return 'dark'
  if (sanitized.value.errors.length) return 'css'
  return null
})

const canApply = computed(() => blocked.value === null)

/**
 * The audit measures the theme variables. Colours written by hand in the CSS
 * box are not part of that measurement, so say so instead of implying the whole
 * theme was checked.
 */
const cssSetsColour = computed(
  () =>
    /(^|[;{\s])color\s*:/i.test(sanitized.value.css) ||
    /(--vp-c-text|--vp-c-brand)/i.test(sanitized.value.css)
)

const blockingReports = computed<AuditReport[]>(() =>
  [lightReport.value, darkReport.value].filter((report) => !report.pass)
)

/** The short reasons shown next to the disabled Apply button. */
const blockers = computed(() => {
  const list: string[] = []
  for (const report of blockingReports.value) {
    for (const check of report.fails.slice(0, 3)) {
      list.push(
        `${report.mode === 'dark' ? 'Dark' : 'Light'}: ${check.label} is ${check.ratio?.toFixed(2)}:1, needs 4.5:1`
      )
    }
  }
  for (const error of sanitized.value.errors.slice(0, 3)) list.push(error)
  return list
})

// The two numbers a reader cares about most, shown when nothing is blocking.
const swatches = computed(() => {
  const pick = (report: AuditReport, label: string) =>
    report.checks.find((check) => check.label === label)
  return [
    {
      dark: pick(darkReport.value, 'Link text on page background'),
      label: 'Links',
      light: pick(lightReport.value, 'Link text on page background')
    },
    {
      dark: pick(darkReport.value, 'Body text on page background'),
      label: 'Body text',
      light: pick(lightReport.value, 'Body text on page background')
    }
  ]
})

onMounted(() => {
  const saved = getCustomSpec()
  if (saved) {
    accent.value = saved.accent
    surface.value = saved.surface
    font.value = saved.font ?? null
  }
  const storedCss = loadCustomCss()
  if (storedCss) css.value = storedCss
})

const onAccentInput = (event: Event) => {
  const value = (event.target as HTMLInputElement).value
  if (/^#[0-9a-f]{6}$/i.test(value)) accent.value = value
}

const apply = () => {
  notice.value = ''
  const result = commitCustomTheme({
    css: sanitized.value.css,
    spec: spec.value
  })
  if (!result.applied) {
    notice.value = result.errors[0] ?? COMMIT_BLOCKED_MESSAGE
    return
  }
  applyCustomTheme(spec.value, result.theme, result.css)
  notice.value = ''
  emit('requestClose')
}

const remove = () => {
  clearCustomTheme()
  notice.value = 'Custom theme removed.'
  if (themeName.value === 'custom') setTheme('color-swarm')
}

watch(css, () => {
  if (notice.value === 'Custom theme removed.') notice.value = ''
})
</script>

<template>
  <div class="custom-theme-panel">
    <button
      type="button"
      class="custom-theme-summary"
      :aria-expanded="open"
      @click="open = !open"
    >
      <span
        class="custom-theme-swatch"
        :style="{ background: accent }"
        aria-hidden="true"
      />
      <span class="custom-theme-summary-text">
        <span class="custom-theme-summary-title">Custom theme</span>
        <span class="custom-theme-summary-state">
          {{ open ? 'Pick a colour, tone and font' : theme.displayName }}
        </span>
      </span>
      <span :class="['custom-theme-badge', canApply ? 'ok' : 'bad']">
        {{ canApply ? 'Contrast OK' : 'Needs a fix' }}
      </span>
    </button>

    <div v-show="open" class="custom-theme-body">
      <label class="custom-theme-field">
        <span class="custom-theme-label">Accent colour</span>
        <span class="custom-theme-accent-row">
          <input
            :value="accent"
            class="custom-theme-color"
            type="color"
            aria-label="Accent colour"
            @input="onAccentInput"
          />
          <code class="custom-theme-hex">{{ accent }}</code>
        </span>
      </label>

      <div class="custom-theme-field">
        <span class="custom-theme-label">Surface tone</span>
        <div class="custom-theme-chips" role="group" aria-label="Surface tone">
          <button
            v-for="option in SURFACE_OPTIONS"
            :key="option.value"
            type="button"
            class="custom-theme-chip"
            :class="{ active: surface === option.value }"
            :aria-pressed="surface === option.value"
            @click="surface = option.value"
          >
            {{ option.label }}
          </button>
        </div>
      </div>

      <label class="custom-theme-field">
        <span class="custom-theme-label">Text style</span>
        <select
          v-model="font"
          class="custom-theme-select"
          aria-label="Text style"
        >
          <option
            v-for="(option, index) in FONT_OPTIONS"
            :key="index"
            :value="option.value"
          >
            {{ option.label }}
          </option>
        </select>
      </label>

      <div
        class="custom-theme-preview"
        :style="{ '--preview-font': font ?? 'inherit' }"
      >
        <div class="custom-theme-preview-pane light">
          <span class="custom-theme-preview-tag">Light</span>
          <p class="custom-theme-preview-title">{{ theme.displayName }}</p>
          <p class="custom-theme-preview-copy">
            Body copy on the page background, with a
            <a class="custom-theme-preview-link" href="#preview">link</a>
            beside it.
          </p>
          <button type="button" class="custom-theme-preview-btn">
            Get started
          </button>
        </div>
        <div class="custom-theme-preview-pane dark">
          <span class="custom-theme-preview-tag">Dark</span>
          <p class="custom-theme-preview-title">{{ theme.displayName }}</p>
          <p class="custom-theme-preview-copy">
            The same text on the dark surface, checked separately.
          </p>
          <button type="button" class="custom-theme-preview-btn">
            Get started
          </button>
        </div>
      </div>

      <div class="custom-theme-audit">
        <div class="custom-theme-audit-row">
          <span class="custom-theme-label">Light mode</span>
          <span
            :class="['custom-theme-verdict', lightReport.pass ? 'ok' : 'bad']"
          >
            {{ summarize(lightReport) }}
          </span>
        </div>
        <div class="custom-theme-audit-row">
          <span class="custom-theme-label">Dark mode</span>
          <span
            :class="['custom-theme-verdict', darkReport.pass ? 'ok' : 'bad']"
          >
            {{ summarize(darkReport) }}
          </span>
        </div>
        <ul v-if="blockers.length" class="custom-theme-issues">
          <li v-for="(item, index) in blockers" :key="index">{{ item }}</li>
        </ul>
        <ul v-else-if="swatches.length" class="custom-theme-issues muted">
          <li v-for="swatch in swatches" :key="swatch.label">
            {{ swatch.label }}: {{ swatch.light?.ratio?.toFixed(2) }}:1 light,
            {{ swatch.dark?.ratio?.toFixed(2) }}:1 dark
          </li>
        </ul>
      </div>

      <details class="custom-theme-css">
        <summary class="custom-theme-label">
          Advanced: custom CSS (optional)
        </summary>
        <textarea
          v-model="css"
          class="custom-theme-textarea"
          rows="6"
          spellcheck="false"
          aria-label="Custom CSS"
          placeholder=".LinkCard { border-radius: 16px }"
        />
        <p v-if="sanitized.errors.length" class="custom-theme-css-msg bad">
          {{ sanitized.errors.join(' ') }}
        </p>
        <p
          v-else-if="sanitized.warnings.length"
          class="custom-theme-css-msg warn"
        >
          {{ sanitized.warnings.length }} line(s) will be skipped:
          {{ sanitized.warnings.slice(0, 2).join(' ') }}
        </p>
        <p v-else-if="css.trim()" class="custom-theme-css-msg ok">
          Looks safe. Network loads, scripts and anything that could hide the
          site controls are stripped before saving.
          <template v-if="cssSetsColour">
            Colours set here are not contrast-checked, so keep the ones you type
            legible yourself.
          </template>
        </p>
      </details>

      <div class="custom-theme-actions">
        <button
          type="button"
          class="custom-theme-apply"
          :disabled="!canApply"
          :title="
            canApply
              ? 'Apply this theme'
              : (blockers[0] ?? 'Fix the contrast first')
          "
          @click="apply"
        >
          Apply theme
        </button>
        <button type="button" class="custom-theme-remove" @click="remove">
          Remove
        </button>
      </div>
      <p v-if="notice" class="custom-theme-notice" role="status">
        {{ notice }}
      </p>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.custom-theme-panel {
  width: 100%;
}

.custom-theme-summary {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 8px 12px;
  color: var(--vp-c-text-1);
  text-align: left;
  background: transparent;
  border: 0;
  border-radius: 6px;
  cursor: pointer;
  transition: background-color 0.2s;

  &:hover {
    background: var(--vp-c-default-soft);
  }
}

.custom-theme-swatch {
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 50%;
}

.custom-theme-summary-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1;
}

.custom-theme-summary-title {
  font-size: 14px;
  font-weight: 500;
}

.custom-theme-summary-state {
  color: var(--vp-c-text-3);
  font-size: 11px;
}

.custom-theme-badge {
  flex-shrink: 0;
  padding: 2px 7px;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.03em;
  border-radius: 999px;

  &.ok {
    color: var(--vp-custom-block-tip-text);
    background: var(--vp-custom-block-tip-bg);
  }

  &.bad {
    color: var(--vp-custom-block-danger-text);
    background: var(--vp-custom-block-danger-bg);
  }
}

.custom-theme-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 4px 12px 12px;
}

.custom-theme-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.custom-theme-label {
  color: var(--vp-c-text-2);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.custom-theme-accent-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.custom-theme-color {
  width: 44px;
  height: 28px;
  padding: 0;
  background: transparent;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  cursor: pointer;
}

.custom-theme-hex {
  color: var(--vp-c-text-2);
  font-size: 12px;
}

.custom-theme-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.custom-theme-chip {
  padding: 4px 10px;
  color: var(--vp-c-text-2);
  font-size: 12px;
  background: var(--vp-c-default-soft);
  border: 1px solid transparent;
  border-radius: 999px;
  cursor: pointer;

  &:hover {
    color: var(--vp-c-text-1);
  }

  &.active {
    color: var(--vp-c-brand-1);
    border-color: var(--vp-c-brand-1);
    font-weight: 500;
  }
}

.custom-theme-select {
  padding: 6px 8px;
  color: var(--vp-c-text-1);
  font-size: 13px;
  background: var(--vp-c-bg-elv);
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
}

.custom-theme-preview {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.custom-theme-preview-pane {
  padding: 10px;
  border-radius: 8px;
  font-family: var(--preview-font);

  &.light {
    --pane-bg: v-bind('theme.modes.light.bg');
    --pane-text: v-bind("theme.modes.light.text?.[1] ?? 'inherit'");
    --pane-link: v-bind('theme.modes.light.brand[1]');
    --pane-btn: v-bind('theme.modes.light.button.brand.bg');
    --pane-btn-text: v-bind('theme.modes.light.button.brand.text');
    background: var(--pane-bg);
    color: var(--pane-text);
  }

  &.dark {
    --pane-bg: v-bind('theme.modes.dark.bg');
    --pane-text: v-bind("theme.modes.dark.text?.[1] ?? 'inherit'");
    --pane-link: v-bind('theme.modes.dark.brand[1]');
    --pane-btn: v-bind('theme.modes.dark.button.brand.bg');
    --pane-btn-text: v-bind('theme.modes.dark.button.brand.text');
    background: var(--pane-bg);
    color: var(--pane-text);
  }
}

.custom-theme-preview-tag {
  display: block;
  margin-bottom: 4px;
  opacity: 0.6;
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.custom-theme-preview-title {
  margin: 0 0 4px;
  font-size: 13px;
  font-weight: 600;
}

.custom-theme-preview-copy {
  margin: 0 0 8px;
  font-size: 11px;
  line-height: 1.45;
}

.custom-theme-preview-link {
  color: var(--pane-link);
  text-decoration: underline;
}

.custom-theme-preview-btn {
  padding: 4px 10px;
  color: var(--pane-btn-text);
  font-size: 11px;
  font-weight: 500;
  background: var(--pane-btn);
  border: 0;
  border-radius: 6px;
  cursor: pointer;
}

.custom-theme-audit {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.custom-theme-audit-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.custom-theme-verdict {
  font-size: 11px;
  text-align: right;

  &.ok {
    color: var(--vp-custom-block-tip-text);
  }

  &.bad {
    color: var(--vp-custom-block-danger-text);
    font-weight: 600;
  }
}

.custom-theme-issues {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0;
  padding-left: 16px;
  color: var(--vp-c-text-2);
  font-size: 11px;
  line-height: 1.4;

  &.muted {
    color: var(--vp-c-text-3);
  }
}

.custom-theme-css {
  margin-top: 2px;
}

.custom-theme-css > summary {
  cursor: pointer;
  list-style: none;

  &::-webkit-details-marker {
    display: none;
  }
}

.custom-theme-textarea {
  width: 100%;
  margin-top: 6px;
  padding: 8px;
  color: var(--vp-c-text-1);
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
  background: var(--vp-c-bg-alt);
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  resize: vertical;
}

.custom-theme-css-msg {
  margin: 6px 0 0;
  font-size: 11px;
  line-height: 1.4;

  &.ok {
    color: var(--vp-custom-block-tip-text);
  }

  &.warn {
    color: var(--vp-custom-block-warning-text);
  }

  &.bad {
    color: var(--vp-custom-block-danger-text);
    font-weight: 600;
  }
}

.custom-theme-actions {
  display: flex;
  gap: 8px;
}

.custom-theme-apply {
  flex: 1;
  padding: 8px 12px;
  color: var(--vp-button-brand-text);
  font-size: 13px;
  font-weight: 500;
  background: var(--vp-button-brand-bg);
  border: 1px solid var(--vp-button-brand-border);
  border-radius: 6px;
  cursor: pointer;

  &:hover:not(:disabled) {
    background: var(--vp-button-brand-hover-bg);
  }

  &:disabled {
    color: var(--vp-c-text-3);
    background: var(--vp-c-default-soft);
    border-color: var(--vp-c-divider);
    cursor: not-allowed;
  }
}

.custom-theme-remove {
  padding: 8px 12px;
  color: var(--vp-c-text-2);
  font-size: 13px;
  background: transparent;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  cursor: pointer;

  &:hover {
    color: var(--vp-c-text-1);
  }
}

.custom-theme-notice {
  margin: 0;
  color: var(--vp-c-text-3);
  font-size: 11px;
}

@media (max-width: 459px) {
  .custom-theme-preview {
    grid-template-columns: 1fr;
  }
}
</style>

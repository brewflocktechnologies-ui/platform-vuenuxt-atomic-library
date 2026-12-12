<script setup lang="ts">
import { computed, inject } from 'vue'
import UTooltip from '@nuxt/ui/components/Tooltip.vue'
import { useNow } from '../../composables/useNow'
import { defaultOptions, platformUiOptionsKey } from '../../options'
import { formatAbsolute, formatRelative, toDate, type TimestampFormat } from './format'

defineOptions({ name: 'PTimestamp' })

const props = withDefaults(
  defineProps<{
    /** A Date, an ISO string or epoch milliseconds. */
    value: Date | string | number | null | undefined
    /** `relative` ("5 minutes ago") updates as time passes. The others show the date and time as written. */
    format?: TimestampFormat
  }>(),
  { format: 'relative' },
)

// Locale and time zone come from the PlatformUI plugin: the agent's own, not the server's.
const options = inject(platformUiOptionsKey, undefined) ?? defaultOptions()
const date = computed(() => toDate(props.value))

// One shared clock for every timestamp on the page; only relative timestamps need it.
const now = props.format === 'relative' ? useNow(15_000) : undefined

const absolute = computed(() =>
  date.value
    ? formatAbsolute(
        date.value,
        props.format === 'relative' ? 'full' : props.format,
        options.locale,
        options.timeZone,
      )
    : '',
)
const text = computed(() => {
  if (!date.value) return ''
  return props.format === 'relative'
    ? formatRelative(date.value, now?.value ?? Date.now(), options.locale)
    : absolute.value
})
</script>

<template>
  <UTooltip v-if="date && format === 'relative'" :text="absolute">
    <time :datetime="date.toISOString()">
      {{ text }}
      <!-- Screen readers get the exact time as well as the relative one. -->
      <span class="sr-only">({{ absolute }})</span>
    </time>
  </UTooltip>
  <time v-else-if="date" :datetime="date.toISOString()">{{ text }}</time>
  <span v-else aria-hidden="true">–</span>
</template>

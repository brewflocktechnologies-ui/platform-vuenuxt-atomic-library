<script setup lang="ts">
import { computed, watch } from 'vue'
import UBadge from '@nuxt/ui/components/Badge.vue'
import { announce } from '../../composables/useAnnouncer'
import { useMessages } from '../../composables/useMessages'
import { useNow } from '../../composables/useNow'
import { slaState, formatDuration, type SlaState } from './sla'

defineOptions({ name: 'PSlaTimer' })

const props = withDefaults(
  defineProps<{
    /** When the reply is due: a Date, an ISO string or epoch milliseconds. */
    dueAt: Date | string | number
    /** The warning state starts this long before the deadline. Default 5 minutes. */
    warnBeforeMs?: number
    size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  }>(),
  { warnBeforeMs: 5 * 60 * 1000, size: undefined },
)

const emit = defineEmits<{ change: [state: SlaState] }>()

const { t } = useMessages()
const now = useNow(1000)
const due = computed(() => new Date(props.dueAt).getTime())
const remaining = computed(() => due.value - now.value)
const state = computed<SlaState>(() => slaState(remaining.value, props.warnBeforeMs))

// sla.ok is success, sla.warning is warning, sla.breached is error (the SLA design tokens).
const COLORS = { ok: 'success', warning: 'warning', breached: 'error' } as const
const ICONS = {
  ok: 'i-lucide-clock',
  warning: 'i-lucide-clock-alert',
  breached: 'i-lucide-triangle-alert',
} as const

const text = computed(() => {
  const time = formatDuration(Math.abs(remaining.value))
  return remaining.value >= 0 ? t('sla.remaining', { time }) : t('sla.overdue', { time })
})

// The visible time ticks every second; screen readers hear only the changes of state. A breach is urgent.
watch(
  state,
  (next, previous) => {
    emit('change', next)
    if (previous === undefined || next === 'ok') return
    announce(t(`sla.announce.${next}`), next === 'breached' ? 'assertive' : 'polite')
  },
  { immediate: true },
)
</script>

<template>
  <UBadge
    role="timer"
    aria-live="off"
    :data-sla="state"
    :color="COLORS[state]"
    variant="subtle"
    :icon="ICONS[state]"
    :size="size"
  >
    <span class="tabular-nums">{{ text }}</span>
    <span class="sr-only"> ({{ t(`sla.${state}`) }})</span>
  </UBadge>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useMessages } from '../../composables/useMessages'
import { PStatusDot } from '../../atoms/StatusDot'

defineOptions({ name: 'PPresenceIndicator' })

const props = withDefaults(
  defineProps<{
    status: 'online' | 'busy' | 'away' | 'offline'
    /** Show the status as text next to the dot. Without it, the dot alone has an accessible name. */
    showLabel?: boolean
  }>(),
  { showLabel: false },
)

// presence.online is success, busy is error, away is warning, offline is neutral (the presence design tokens).
const COLORS = { online: 'success', busy: 'error', away: 'warning', offline: 'neutral' } as const

const { t } = useMessages()
const label = computed(() => t(`presence.${props.status}`))
</script>

<template>
  <span class="inline-flex items-center gap-1.5" :data-status="status">
    <!-- With visible text the dot is decorative, so screen readers do not read the status twice. -->
    <span v-if="showLabel" aria-hidden="true" class="inline-flex">
      <PStatusDot :color="COLORS[status]" :label="label" />
    </span>
    <PStatusDot v-else :color="COLORS[status]" :label="label" />
    <span v-if="showLabel" class="text-sm text-default">{{ label }}</span>
  </span>
</template>

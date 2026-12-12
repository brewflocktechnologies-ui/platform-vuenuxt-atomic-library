<script setup lang="ts">
import { computed } from 'vue'
import UBadge from '@nuxt/ui/components/Badge.vue'
import { useMessages } from '../../composables/useMessages'

defineOptions({ name: 'PHandoffReasonTag' })

const props = defineProps<{
  /** Why the AI handed the conversation over. */
  reason: 'refund' | 'complaint' | 'human-requested' | 'low-confidence' | 'policy' | 'other'
}>()

const ICONS = {
  refund: 'i-lucide-receipt',
  complaint: 'i-lucide-message-square-warning',
  'human-requested': 'i-lucide-user-round',
  'low-confidence': 'i-lucide-circle-help',
  policy: 'i-lucide-scale',
  other: 'i-lucide-ellipsis',
} as const

const { t } = useMessages()
const label = computed(() => t(`handoff.${props.reason}`))
</script>

<template>
  <UBadge
    color="neutral"
    variant="outline"
    size="sm"
    :icon="ICONS[reason]"
    :label="label"
    :data-reason="reason"
  />
</template>

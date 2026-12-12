<script setup lang="ts">
import { computed } from 'vue'
import UBadge from '@nuxt/ui/components/Badge.vue'
import UTooltip from '@nuxt/ui/components/Tooltip.vue'
import { useMessages } from '../../composables/useMessages'

defineOptions({ name: 'PAiLabel' })

const props = defineProps<{
  /** What the AI based its answer on, shown to the agent. */
  sources?: string[]
  /** How sure the AI is, from 0 to 1. */
  confidence?: number
}>()

const { t } = useMessages()

// The internal label is always "AI" (the customer-facing wording is a tenant setting, elsewhere).
const detail = computed(() =>
  [
    props.sources?.length ? t('ai.sources', { sources: props.sources.join(', ') }) : '',
    props.confidence === undefined
      ? ''
      : t('ai.confidence', { percent: Math.round(props.confidence * 100) }),
  ]
    .filter(Boolean)
    .join('. '),
)
</script>

<template>
  <UTooltip v-if="detail" :text="detail">
    <UBadge color="info" variant="subtle" icon="i-lucide-sparkles" :label="t('ai.label')" size="sm">
      <template #default>
        {{ t('ai.label') }}
        <!-- Screen readers get the sources and confidence too; the tooltip is for the mouse. -->
        <span class="sr-only">. {{ detail }}</span>
      </template>
    </UBadge>
  </UTooltip>
  <UBadge
    v-else
    color="info"
    variant="subtle"
    icon="i-lucide-sparkles"
    :label="t('ai.label')"
    size="sm"
  />
</template>

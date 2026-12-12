<script setup lang="ts">
import { computed } from 'vue'
import UEmpty from '@nuxt/ui/components/Empty.vue'
import { useMessages } from '../../composables/useMessages'

defineOptions({ name: 'PEmptyState' })

const props = defineProps<{
  /** What kind of empty it is, so each pane says the right thing. */
  kind: 'no-conversations' | 'no-messages' | 'no-selection' | 'no-results' | 'error'
  /** Overrides the text for the kind. */
  title?: string
  description?: string
}>()

const ICONS = {
  'no-conversations': 'i-lucide-inbox',
  'no-messages': 'i-lucide-message-circle',
  'no-selection': 'i-lucide-message-square',
  'no-results': 'i-lucide-search-x',
  error: 'i-lucide-circle-alert',
} as const

const { t } = useMessages()
const title = computed(() => props.title ?? t(`empty.${props.kind}.title`))
const description = computed(() => props.description ?? t(`empty.${props.kind}.description`))
</script>

<template>
  <UEmpty :icon="ICONS[kind]" :title="title" :description="description" :data-kind="kind">
    <!-- A button such as "Try again" goes in the actions slot. -->
    <template v-if="$slots.actions" #actions><slot name="actions" /></template>
  </UEmpty>
</template>

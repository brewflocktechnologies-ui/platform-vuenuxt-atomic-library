<script setup lang="ts">
import { computed, useId } from 'vue'
import UChatMessage from '@nuxt/ui/components/ChatMessage.vue'
import UIcon from '@nuxt/ui/components/Icon.vue'
import { useMessages } from '../../composables/useMessages'
import { PAiLabel } from '../AiLabel'
import { PTimestamp } from '../../atoms/Timestamp'

defineOptions({ name: 'PMessageBubble' })

const props = defineProps<{
  /** Who wrote it. Each author looks different, and never by colour alone. */
  author: 'customer' | 'ai' | 'agent' | 'system' | 'note'
  text: string
  /** The author's name, for example the customer's, shown for screen readers. */
  name?: string
  /** When it was sent. */
  at?: Date | string | number
  /** Delivery state of a message the agent sent. */
  status?: 'sending' | 'sent' | 'delivered' | 'read' | 'failed'
  /** Sources and confidence of an AI message. */
  ai?: { sources?: string[]; confidence?: number }
}>()

const { t } = useMessages()
const id = useId()

// Each author picks between options Nuxt UI's UChatMessage already has: side, variant and colour.
// customer is a neutral soft bubble on the left, ai an info subtle bubble on the left, agent a solid primary bubble on
// the right, system a quiet centred line, note a warning subtle bubble on the right (the author design tokens).
const LOOKS = {
  customer: { role: 'user', side: 'left', variant: 'soft', color: 'neutral' },
  ai: { role: 'assistant', side: 'left', variant: 'subtle', color: 'info' },
  agent: { role: 'assistant', side: 'right', variant: 'solid', color: 'primary' },
  system: { role: 'system', side: 'left', variant: 'naked', color: 'neutral' },
  note: { role: 'user', side: 'right', variant: 'subtle', color: 'warning' },
} as const

const look = computed(() => LOOKS[props.author])
const parts = computed(() => [{ type: 'text' as const, text: props.text }])
const authorLabel = computed(() => props.name ?? t(`author.${props.author}`))
const showStatus = computed(
  () => props.status && (props.author === 'agent' || props.author === 'note'),
)

const STATUS_ICONS = {
  sending: 'i-lucide-clock',
  sent: 'i-lucide-check',
  delivered: 'i-lucide-check-check',
  read: 'i-lucide-eye',
  failed: 'i-lucide-circle-alert',
} as const
</script>

<template>
  <div
    class="flex flex-col gap-1"
    :class="{ 'items-end': look.side === 'right', 'items-center text-center': author === 'system' }"
    :data-author="author"
  >
    <!-- Screen readers hear who wrote it, then the text. -->
    <span class="sr-only">{{ authorLabel }}:</span>
    <UChatMessage
      :id="id"
      :role="look.role"
      :parts="parts"
      :side="look.side"
      :variant="look.variant"
      :color="look.color"
    >
      <template v-if="author === 'ai'" #header>
        <PAiLabel :sources="ai?.sources" :confidence="ai?.confidence" />
      </template>
      <template v-else-if="author === 'note'" #header>
        <!-- A private note must be unmissable: a label and a lock, not only a colour. -->
        <span class="inline-flex items-center gap-1 text-xs font-medium">
          <UIcon name="i-lucide-lock" class="size-3.5" />
          {{ t('author.note') }}
        </span>
      </template>
      <template #content>
        <span class="whitespace-pre-wrap">{{ text }}</span>
      </template>
    </UChatMessage>

    <div v-if="at || showStatus" class="flex items-center gap-2 text-xs text-muted">
      <PTimestamp v-if="at" :value="at" format="time" />
      <span
        v-if="showStatus && status"
        class="inline-flex items-center gap-1"
        :data-status="status"
      >
        <UIcon :name="STATUS_ICONS[status]" class="size-3.5" />
        {{ t(`message.status.${status}`) }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import UButton from '@nuxt/ui/components/Button.vue'
import { announce } from '../../composables/useAnnouncer'
import { useMessages } from '../../composables/useMessages'
import { PMessageBubble } from '../../molecules/MessageBubble'
import { PTypingIndicator } from '../../molecules/TypingIndicator'
import { PEmptyState } from '../../molecules/EmptyState'
import { PSkeleton } from '../../atoms/Skeleton'
import { PTimestamp } from '../../atoms/Timestamp'
import type { ChatMessage, PaneState } from '../../types'

defineOptions({ name: 'PChatThread' })

const props = withDefaults(
  defineProps<{
    messages: ChatMessage[]
    state?: PaneState
    /** Someone is typing. A name says who; `true` says only "Typing". */
    typing?: string | boolean
    label?: string
  }>(),
  { state: 'ready', typing: false, label: undefined },
)

const emit = defineEmits<{ retry: [] }>()

const { t, timeZone } = useMessages()
const scroller = ref<HTMLElement | null>(null)
const atBottom = ref(true)
const unseen = ref(0)

/** Within this many pixels of the end counts as "at the bottom". */
const BOTTOM_SLACK = 80

function measure() {
  const el = scroller.value
  if (!el) return
  atBottom.value = el.scrollHeight - el.scrollTop - el.clientHeight <= BOTTOM_SLACK
  if (atBottom.value) unseen.value = 0
}

async function scrollToBottom() {
  await nextTick()
  const el = scroller.value
  if (!el) return
  el.scrollTop = el.scrollHeight
  atBottom.value = true
  unseen.value = 0
}

const dayKey = (at: ChatMessage['at']) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(at))

// A date line before the first message of each day.
const rows = computed(() =>
  props.messages.map((message, i) => ({
    message,
    newDay: i === 0 || dayKey(message.at) !== dayKey(props.messages[i - 1]!.at),
  })),
)

const INBOUND = new Set<ChatMessage['author']>(['customer', 'ai'])

watch(
  () => props.messages.length,
  (now, before) => {
    if (before === undefined || now <= before) return
    const added = props.messages.slice(before)
    const last = added.at(-1)!
    // The agent's own messages always scroll into view. Others only when the agent is already at the end.
    if (atBottom.value || !INBOUND.has(last.author)) scrollToBottom()
    else unseen.value += added.length
    // New messages from the other side are read out politely; the thread itself is not a live region.
    for (const m of added.filter((x) => INBOUND.has(x.author))) {
      const who = m.name ?? t(`author.${m.author}`)
      announce(
        t('thread.announce', {
          name: who,
          text: m.text.length > 140 ? `${m.text.slice(0, 140)}…` : m.text,
        }),
      )
    }
  },
)

onMounted(scrollToBottom)
watch(
  () => props.state,
  (s) => s === 'ready' && scrollToBottom(),
)

defineExpose({ scrollToBottom })
</script>

<template>
  <div
    class="relative flex h-full min-h-0 flex-col"
    :aria-busy="state === 'loading'"
    :data-state="state"
  >
    <div v-if="state === 'loading'" role="status" class="flex flex-col gap-4 p-4">
      <span class="sr-only">{{ t('thread.loading') }}</span>
      <div
        v-for="n in 4"
        :key="n"
        aria-hidden="true"
        class="flex flex-col gap-2"
        :class="n % 2 ? 'items-start' : 'items-end'"
      >
        <PSkeleton class="h-10 w-2/3 max-w-sm" />
      </div>
    </div>

    <PEmptyState v-else-if="state === 'error'" kind="error" class="flex-1">
      <template #actions>
        <UButton
          color="neutral"
          variant="outline"
          :label="t('action.retry')"
          @click="emit('retry')"
        />
      </template>
    </PEmptyState>

    <PEmptyState
      v-else-if="state === 'empty' || !messages.length"
      kind="no-messages"
      class="flex-1"
    />

    <template v-else>
      <!-- role=log: a scrolling history. It does not announce by itself (aria-live off); new messages are announced by useAnnouncer. -->
      <div
        ref="scroller"
        role="log"
        aria-live="off"
        tabindex="0"
        class="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
        :aria-label="label ?? t('thread.label')"
        @scroll.passive="measure"
      >
        <template v-for="row in rows" :key="row.message.id">
          <div
            v-if="row.newDay"
            role="separator"
            class="flex items-center gap-3 py-1 text-xs text-muted"
          >
            <span class="h-px flex-1 bg-(--p-color-border-default)" />
            <PTimestamp :value="row.message.at" format="date" />
            <span class="h-px flex-1 bg-(--p-color-border-default)" />
          </div>
          <PMessageBubble
            :author="row.message.author"
            :text="row.message.text"
            :name="row.message.name"
            :at="row.message.at"
            :status="row.message.status"
            :ai="row.message.ai"
          />
        </template>
        <PTypingIndicator v-if="typing" :name="typeof typing === 'string' ? typing : undefined" />
      </div>

      <UButton
        v-if="unseen > 0"
        class="absolute start-1/2 bottom-3 -translate-x-1/2 rtl:translate-x-1/2"
        size="sm"
        color="primary"
        icon="i-lucide-arrow-down"
        @click="scrollToBottom"
      >
        {{ t('thread.newMessages') }} ({{ unseen }})
      </UButton>
    </template>
  </div>
</template>

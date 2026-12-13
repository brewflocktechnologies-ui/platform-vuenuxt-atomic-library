<script setup lang="ts">
import { nextTick, useTemplateRef, watch } from 'vue'
import UButton from '@nuxt/ui/components/Button.vue'
import UChatMessage from '@nuxt/ui/components/ChatMessage.vue'
import UEmpty from '@nuxt/ui/components/Empty.vue'
import USkeleton from '@nuxt/ui/components/Skeleton.vue'
import { useMessages } from '../../composables/useMessages'
import type { PaneState } from '../../types'
import type { PanelMessage } from './types'

defineOptions({ name: 'PConversationPanel' })

const props = withDefaults(
  defineProps<{
    /** Changes when another conversation is shown. */
    threadId: string
    name: string
    subtitle?: string
    messages: PanelMessage[]
    state?: PaneState
  }>(),
  { subtitle: undefined, state: 'ready' },
)
const emit = defineEmits<{ retry: [] }>()
const { t } = useMessages()

// Keep the newest message in view.
const scroller = useTemplateRef<HTMLDivElement>('scroller')
watch(
  () => [props.threadId, props.messages.length],
  async () => {
    await nextTick()
    scroller.value?.scrollTo?.({ top: scroller.value.scrollHeight })
  },
  { immediate: true },
)

const textPart = (message: PanelMessage) => [{ type: 'text' as const, text: message.text }]
</script>

<template>
  <section
    data-part="conversation-panel"
    class="flex min-h-0 min-w-0 flex-col overflow-hidden bg-default"
    :aria-label="t('conversation.with', { name })"
  >
    <header
      class="flex min-h-[67px] items-center gap-3 border-b border-default bg-default px-5 py-3.5"
    >
      <!-- A way back to the list, on narrow screens. -->
      <slot name="back" />
      <div class="min-w-0 flex-1">
        <h2 class="text-[16px] font-bold">{{ name }}</h2>
        <p v-if="subtitle" class="text-[12px] text-muted">{{ subtitle }}</p>
      </div>
      <slot name="action" />
    </header>

    <div
      ref="scroller"
      class="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto p-5 focus-visible:-outline-offset-3"
      role="region"
      :aria-label="t('conversation.messages')"
      tabindex="0"
    >
      <UEmpty
        v-if="state === 'error'"
        variant="naked"
        size="sm"
        :description="t('conversation.error')"
        role="alert"
      >
        <template #actions>
          <UButton
            data-part="link-action"
            variant="link"
            :label="t('action.retry')"
            @click="emit('retry')"
          />
        </template>
      </UEmpty>
      <div v-else-if="state === 'loading'" class="flex flex-col gap-3.5" role="status">
        <span class="sr-only">{{ t('conversation.loading') }}</span>
        <USkeleton v-for="n in 3" :key="n" class="h-12 w-2/3" />
      </div>
      <template v-else>
        <UChatMessage
          v-for="message in messages"
          :id="message.id"
          :key="message.id"
          data-part="message"
          :data-side="message.side"
          class="shrink-0"
          :role="message.side === 'start' ? 'user' : 'assistant'"
          :side="message.side === 'start' ? 'left' : 'right'"
          :variant="message.side === 'start' ? 'outline' : 'soft'"
          :color="message.side === 'start' ? 'neutral' : 'primary'"
          :parts="textPart(message)"
        >
          <template #content>
            <span class="sr-only">{{ message.author }}: </span>
            <span class="whitespace-pre-wrap">{{ message.text }}</span>
          </template>
        </UChatMessage>
      </template>
    </div>

    <!-- Usually a PHandoffNotice, then a PReplyBox. -->
    <slot name="notice" />
    <slot name="reply" />
  </section>
</template>

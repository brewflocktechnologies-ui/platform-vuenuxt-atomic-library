<script setup lang="ts">
import UButton from '@nuxt/ui/components/Button.vue'
import UTextarea from '@nuxt/ui/components/Textarea.vue'
import { useMessages } from '../../composables/useMessages'

defineOptions({ name: 'PReplyBox' })

defineProps<{
  /** Who the reply goes to. It names the box. */
  recipient: string
  submitLabel?: string
}>()
const emit = defineEmits<{ send: [text: string] }>()
const draft = defineModel<string>({ default: '' })
const { t } = useMessages()

function send() {
  const text = draft.value.trim()
  if (!text) return
  emit('send', text)
  draft.value = ''
}

/** Enter sends; Shift + Enter is left alone, so it starts a new line. */
function onEnter(event: KeyboardEvent) {
  // Enter also confirms a word being composed by an input method.
  if (event.isComposing) return
  event.preventDefault()
  send()
}
</script>

<template>
  <form
    data-part="reply-box"
    class="mx-5 mb-[18px] flex flex-col gap-2.5 rounded-lg border border-accented bg-default p-3 focus-within:border-primary focus-within:ring-3 focus-within:ring-primary/20 max-[479px]:mx-3 max-[479px]:mb-3"
    @submit.prevent="send"
  >
    <UTextarea
      v-model="draft"
      data-part="reply-input"
      class="w-full"
      variant="none"
      name="reply"
      :rows="2"
      :aria-label="t('reply.label', { name: recipient })"
      :placeholder="t('reply.hint', { name: recipient })"
      @keydown.enter.exact="onEnter"
    />
    <div class="flex items-center justify-between gap-3">
      <span class="text-[12px] text-muted max-[479px]:invisible">{{ t('reply.newline') }}</span>
      <UButton
        data-part="primary-action send-action"
        type="submit"
        :label="submitLabel ?? t('reply.send')"
      />
    </div>
  </form>
</template>

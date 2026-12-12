<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import UCard from '@nuxt/ui/components/Card.vue'
import { announce } from '../../composables/useAnnouncer'
import { useMessages } from '../../composables/useMessages'
import { PButton } from '../../atoms/Button'
import { PSpinner } from '../../atoms/Spinner'
import { PTextarea } from '../../atoms/Textarea'
import { PAlert } from '../../molecules/Alert'
import { PAiLabel } from '../../molecules/AiLabel'
import type { AiDraft } from '../../types'

defineOptions({ name: 'PAiDraftPanel' })

const props = defineProps<{ draft: AiDraft }>()

const emit = defineEmits<{
  /** Send the draft as it is (or as edited). */
  approve: [text: string]
  /** The agent changed the text and saved the change. */
  edit: [text: string]
  discard: []
  retry: []
}>()

const { t } = useMessages()
const editing = ref(false)
const edited = ref('')
const editorBox = ref<HTMLElement | null>(null)

const streaming = computed(() => props.draft.status === 'streaming')
const failed = computed(() => props.draft.status === 'error')

function startEdit() {
  edited.value = props.draft.text
  editing.value = true
  nextTick(() => editorBox.value?.querySelector('textarea')?.focus())
}

function saveEdit() {
  emit('edit', edited.value)
  editing.value = false
}

// The draft arrives word by word, so it is announced only when it is complete.
watch(
  () => props.draft.status,
  (now, before) => {
    if (before === 'streaming' && now === 'ready') announce(t('draft.ready'))
    if (now === 'error') announce(t('draft.error'))
  },
)
</script>

<template>
  <UCard :data-status="draft.status" variant="subtle">
    <template #header>
      <div class="flex items-center gap-2">
        <PAiLabel :sources="draft.sources" :confidence="draft.confidence" />
        <h3 class="text-sm font-semibold text-highlighted">{{ t('draft.title') }}</h3>
        <PSpinner v-if="streaming" size="sm" :label="t('draft.writing')" class="ms-auto" />
      </div>
    </template>

    <PAlert
      v-if="failed"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      :title="t('draft.unavailable')"
      :description="t('draft.unavailableHint')"
    />

    <div v-else-if="editing" ref="editorBox">
      <PTextarea
        v-model="edited"
        autoresize
        :rows="3"
        class="w-full"
        :aria-label="t('draft.editLabel')"
      />
    </div>

    <!-- aria-live is off: the text changes many times while it streams, and the finished draft is announced once. -->
    <p
      v-else
      class="whitespace-pre-wrap text-sm text-default"
      aria-live="off"
      :aria-busy="streaming"
    >
      {{ draft.text }}
    </p>

    <template #footer>
      <div class="flex flex-wrap items-center gap-2">
        <template v-if="failed">
          <PButton
            color="neutral"
            variant="outline"
            icon="i-lucide-refresh-cw"
            @click="emit('retry')"
            >{{ t('action.retry') }}</PButton
          >
          <PButton color="neutral" variant="ghost" @click="emit('discard')">{{
            t('draft.discard')
          }}</PButton>
        </template>
        <template v-else-if="editing">
          <PButton color="primary" icon="i-lucide-check" @click="saveEdit">{{
            t('draft.save')
          }}</PButton>
          <PButton color="neutral" variant="ghost" @click="editing = false">{{
            t('draft.cancel')
          }}</PButton>
        </template>
        <template v-else>
          <PButton
            color="primary"
            icon="i-lucide-send"
            :disabled="streaming"
            @click="emit('approve', draft.text)"
            >{{ t('draft.approve') }}</PButton
          >
          <PButton
            color="neutral"
            variant="outline"
            icon="i-lucide-pencil"
            :disabled="streaming"
            @click="startEdit"
            >{{ t('draft.edit') }}</PButton
          >
          <PButton
            color="neutral"
            variant="ghost"
            icon="i-lucide-trash-2"
            @click="emit('discard')"
            >{{ t('draft.discard') }}</PButton
          >
        </template>
      </div>
    </template>
  </UCard>
</template>

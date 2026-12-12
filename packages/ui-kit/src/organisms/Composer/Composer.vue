<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { useMessages } from '../../composables/useMessages'
import { PButton } from '../../atoms/Button'
import { PIcon } from '../../atoms/Icon'
import { PIconButton } from '../../atoms/IconButton'
import { PKbd } from '../../atoms/Kbd'
import { PTextarea } from '../../atoms/Textarea'
import { PAttachmentChip } from '../../molecules/AttachmentChip'
import { PCannedResponseItem } from '../../molecules/CannedResponseItem'
import { POwnerBadge } from '../../molecules/OwnerBadge'
import type { Attachment, CannedResponse, ConversationOwner } from '../../types'

defineOptions({ name: 'PComposer' })

const props = withDefaults(
  defineProps<{
    /** Who has the conversation. Only the signed-in agent (`me`) can write; the others see why and how to take over. */
    owner?: ConversationOwner
    ownerName?: string
    /** The draft. */
    modelValue?: string
    /** `reply` goes to the customer. `note` is private to the team. */
    mode?: 'reply' | 'note'
    attachments?: Attachment[]
    canned?: CannedResponse[]
    sending?: boolean
  }>(),
  {
    owner: 'me',
    ownerName: undefined,
    modelValue: '',
    mode: 'reply',
    attachments: () => [],
    canned: () => [],
    sending: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [text: string]
  'update:mode': [mode: 'reply' | 'note']
  send: [message: { text: string; mode: 'reply' | 'note'; attachments: Attachment[] }]
  takeOver: []
  claim: []
  attach: [files: File[]]
  removeAttachment: [id: string]
}>()

const { t } = useMessages()
const uid = useId()
const fileInput = ref<HTMLInputElement | null>(null)
const activeCanned = ref(0)
const dismissedFor = ref<string | null>(null)

const isNote = computed(() => props.mode === 'note')
const canSend = computed(
  () => !props.sending && (props.modelValue.trim().length > 0 || props.attachments.length > 0),
)

// "/" at the start of the text opens the saved replies. The rest of the word filters them.
const slashQuery = computed(() => /^\/(\S*)$/.exec(props.modelValue)?.[1])
const matches = computed(() => {
  const q = slashQuery.value?.toLowerCase()
  if (q === undefined || dismissedFor.value === props.modelValue) return []
  return props.canned.filter(
    (c) =>
      !q ||
      c.title.toLowerCase().includes(q) ||
      (c.shortcut ?? []).join('').toLowerCase().includes(q),
  )
})
const cannedOpen = computed(() => !isNote.value && matches.value.length > 0)
const cannedId = (id: string) => `${uid}-canned-${id}`

function setText(text: string) {
  emit('update:modelValue', text)
  activeCanned.value = 0
  dismissedFor.value = null
}

function insertCanned(c: CannedResponse) {
  setText(c.text)
}

function send() {
  if (!canSend.value) return
  emit('send', { text: props.modelValue.trim(), mode: props.mode, attachments: props.attachments })
}

function onKeydown(e: KeyboardEvent) {
  if (e.isComposing) return // never send while an input method is composing a character
  if (cannedOpen.value) {
    const last = matches.value.length - 1
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      activeCanned.value = Math.min(activeCanned.value + 1, last)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      activeCanned.value = Math.max(activeCanned.value - 1, 0)
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault()
      insertCanned(matches.value[activeCanned.value]!)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      dismissedFor.value = props.modelValue
    }
    return
  }
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    send()
  }
}

function onFiles(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.files?.length) emit('attach', [...input.files])
  input.value = ''
}
</script>

<template>
  <!-- Not the agent's conversation: say who has it and offer the way in. -->
  <div
    v-if="owner !== 'me'"
    class="flex flex-wrap items-center gap-3 rounded-md border border-default p-3"
    :data-owner="owner"
    role="group"
    :aria-label="t('composer.reply')"
  >
    <POwnerBadge :owner="owner" :name="ownerName" />
    <p class="min-w-0 flex-1 text-sm text-default">
      {{
        owner === 'teammate'
          ? t('composer.owner.teammate', { name: ownerName ?? t('owner.teammate') })
          : t(`composer.owner.${owner}`)
      }}
    </p>
    <PButton v-if="owner === 'queue'" color="primary" icon="i-lucide-hand" @click="emit('claim')">{{
      t('composer.claim')
    }}</PButton>
    <PButton
      v-else
      color="primary"
      variant="outline"
      icon="i-lucide-arrow-right-left"
      @click="emit('takeOver')"
      >{{ t('composer.takeOver') }}</PButton
    >
  </div>

  <!-- The agent's conversation: a reply, or a private note that looks different and says so. -->
  <div
    v-else
    class="relative flex flex-col gap-2 rounded-md border p-2"
    :class="isNote ? 'border-author-note-border bg-author-note-bg' : 'border-default'"
    :data-mode="mode"
  >
    <div role="group" :aria-label="t('composer.mode')" class="flex items-center gap-1">
      <PButton
        size="xs"
        color="neutral"
        :variant="isNote ? 'ghost' : 'soft'"
        icon="i-lucide-reply"
        :aria-pressed="!isNote"
        @click="emit('update:mode', 'reply')"
      >
        {{ t('composer.reply') }}
      </PButton>
      <PButton
        size="xs"
        color="neutral"
        :variant="isNote ? 'soft' : 'ghost'"
        icon="i-lucide-lock"
        :aria-pressed="isNote"
        @click="emit('update:mode', 'note')"
      >
        {{ t('composer.note') }}
      </PButton>
      <span
        v-if="isNote"
        class="ms-2 inline-flex items-center gap-1 text-xs font-medium text-author-note-text"
      >
        <PIcon name="i-lucide-lock" class="size-3.5" />
        {{ t('composer.noteHint') }}
      </span>
    </div>

    <ul v-if="attachments.length" class="flex flex-wrap gap-2" :aria-label="t('composer.attach')">
      <li v-for="a in attachments" :key="a.id">
        <PAttachmentChip
          :name="a.name"
          :bytes="a.bytes"
          :type="a.type"
          :url="a.url"
          :status="a.status"
          removable
          @remove="emit('removeAttachment', a.id)"
        />
      </li>
    </ul>

    <ul
      v-if="cannedOpen"
      :id="`${uid}-canned`"
      role="listbox"
      :aria-label="t('composer.canned')"
      class="max-h-48 overflow-y-auto rounded-md border border-default bg-default p-1 shadow-overlay"
    >
      <li v-for="(c, i) in matches" :key="c.id" role="presentation">
        <PCannedResponseItem
          :id="cannedId(c.id)"
          role="option"
          tabindex="-1"
          :aria-selected="i === activeCanned"
          :title="c.title"
          :preview="c.text"
          :shortcut="c.shortcut"
          :class="{ 'bg-elevated': i === activeCanned }"
          @click="insertCanned(c)"
        />
      </li>
    </ul>

    <div class="max-h-(--p-composer-max-height) overflow-y-auto">
      <PTextarea
        :model-value="modelValue"
        autoresize
        :rows="2"
        :maxrows="10"
        variant="none"
        class="w-full"
        :placeholder="isNote ? t('composer.placeholder.note') : t('composer.placeholder.reply')"
        :aria-label="isNote ? t('composer.noteLabel') : t('composer.replyLabel')"
        role="combobox"
        aria-autocomplete="list"
        :aria-expanded="cannedOpen"
        :aria-controls="cannedOpen ? `${uid}-canned` : undefined"
        :aria-activedescendant="
          cannedOpen && matches[activeCanned] ? cannedId(matches[activeCanned]!.id) : undefined
        "
        @update:model-value="setText"
        @keydown="onKeydown"
      />
    </div>

    <div class="flex items-center gap-2">
      <input
        ref="fileInput"
        type="file"
        multiple
        hidden
        tabindex="-1"
        aria-hidden="true"
        @change="onFiles"
      />
      <PIconButton
        :label="t('composer.attach')"
        icon="i-lucide-paperclip"
        size="sm"
        @click="fileInput?.click()"
      />
      <span class="ms-auto hidden items-center gap-1 text-xs text-muted sm:inline-flex">
        <PKbd value="enter" size="sm" /> {{ t('composer.sendHint') }}
      </span>
      <PButton
        :color="isNote ? 'warning' : 'primary'"
        :loading="sending"
        :disabled="!canSend"
        icon="i-lucide-send"
        @click="send"
      >
        {{ isNote ? t('composer.addNote') : t('composer.send') }}
      </PButton>
    </div>
  </div>
</template>

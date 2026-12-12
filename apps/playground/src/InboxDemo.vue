<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  PAppShell,
  PChatThread,
  PCommandPalette,
  PComposer,
  PContactPanel,
  PConversationList,
  PFilterBar,
  PHandoffPacketCard,
  PInboxLayout,
  POwnerBadge,
  PShortcutSheet,
  type Attachment,
  type ChatMessage,
  type CommandGroup,
  type ConversationOwner,
  type FilterState,
  type PresenceStatus,
} from '@brewflocktechnologies-ui/ui-kit'

// A tiny in-memory inbox, built only from kit components. It shows how the pieces fit together; the real
// dashboard replaces the data and the handlers with its API.
interface Conversation {
  id: string
  contactName: string
  email: string
  owner: ConversationOwner
  ownerName?: string
  unread: number
  messages: ChatMessage[]
  handoff?: boolean
}

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000)
let nextId = 100

const conversations = ref<Conversation[]>([
  {
    id: 'c1',
    contactName: 'Ada Lovelace',
    email: 'ada@example.com',
    owner: 'ai',
    unread: 2,
    handoff: true,
    messages: [
      {
        id: 'm1',
        author: 'customer',
        name: 'Ada',
        text: 'Hi, I was charged twice for order 1042.',
        at: ago(8),
      },
      {
        id: 'm2',
        author: 'ai',
        text: 'I can see two charges. I am passing you to a person.',
        at: ago(7),
        ai: { sources: ['Order 1042'], confidence: 0.82 },
      },
      { id: 'm3', author: 'system', text: 'Conversation handed to you by AI', at: ago(7) },
    ],
  },
  {
    id: 'c2',
    contactName: 'Grace Hopper',
    email: 'grace@example.com',
    owner: 'queue',
    unread: 0,
    messages: [
      { id: 'm4', author: 'customer', name: 'Grace', text: 'Where is my order?', at: ago(20) },
    ],
  },
  {
    id: 'c3',
    contactName: 'Alan Turing',
    email: 'alan@example.com',
    owner: 'teammate',
    ownerName: 'Margaret H.',
    unread: 0,
    messages: [
      { id: 'm5', author: 'customer', name: 'Alan', text: 'Can I change my address?', at: ago(45) },
    ],
  },
])

const openId = ref<string>('')
const filters = ref<FilterState>({ tab: 'all', search: '', chips: [] })
const draft = ref('')
const mode = ref<'reply' | 'note'>('reply')
const attachments = ref<Attachment[]>([])
const status = ref<PresenceStatus>('online')
const paletteOpen = ref(false)
const shortcutsOpen = ref(false)
const contactOpen = ref(false)

const open = computed(() => conversations.value.find((c) => c.id === openId.value))
const visible = computed(() => {
  const q = filters.value.search.trim().toLowerCase()
  return conversations.value
    .filter(
      (c) =>
        filters.value.tab === 'all' ||
        (filters.value.tab === 'mine' && c.owner === 'me') ||
        (filters.value.tab === 'queue' && c.owner === 'queue') ||
        (filters.value.tab === 'ai' && c.owner === 'ai'),
    )
    .filter((c) => !q || c.contactName.toLowerCase().includes(q))
    .map((c) => ({
      id: c.id,
      contactName: c.contactName,
      preview: c.messages.at(-1)?.text ?? '',
      lastAt: c.messages.at(-1)?.at ?? ago(0),
      owner: c.owner,
      ownerName: c.ownerName,
      unread: c.unread,
    }))
})

function select(id: string) {
  openId.value = id
  const c = conversations.value.find((x) => x.id === id)
  if (c) c.unread = 0
}

function push(c: Conversation, message: Omit<ChatMessage, 'id' | 'at'>) {
  c.messages = [...c.messages, { ...message, id: `m${nextId++}`, at: new Date() }]
}

function takeOver() {
  const c = open.value
  if (!c) return
  c.owner = 'me'
  c.ownerName = undefined
  push(c, { author: 'system', text: 'You took over this conversation' })
}

function send({ text, mode: m }: { text: string; mode: 'reply' | 'note' }) {
  const c = open.value
  if (!c) return
  push(c, {
    author: m === 'note' ? 'note' : 'agent',
    text,
    status: m === 'note' ? undefined : 'sent',
  })
  draft.value = ''
}

function handBack(instruction: string) {
  const c = open.value
  if (!c) return
  c.owner = 'ai'
  push(c, {
    author: 'system',
    text: instruction ? `Handed back to AI: ${instruction}` : 'Handed back to AI',
  })
}

const palette = computed<CommandGroup[]>(() => [
  {
    id: 'conversations',
    label: 'Conversations',
    items: conversations.value.map((c) => ({
      id: c.id,
      label: c.contactName,
      icon: 'i-lucide-message-square',
      onSelect: () => select(c.id),
    })),
  },
  {
    id: 'actions',
    label: 'Actions',
    items: [{ id: 'take', label: 'Take over', icon: 'i-lucide-hand', onSelect: takeOver }],
  },
])

const navigation = [
  { label: 'Inbox', icon: 'i-lucide-inbox', to: '/', active: true },
  { label: 'Settings', icon: 'i-lucide-settings', to: '/settings' },
]
</script>

<template>
  <PAppShell
    v-model:agent-status="status"
    :brand="{ name: 'Acme Support' }"
    :navigation="navigation"
  >
    <PInboxLayout v-model:contact-open="contactOpen" :selected="!!open" @back="openId = ''">
      <template #list-header><PFilterBar v-model="filters" /></template>
      <template #list
        ><PConversationList
          :model-value="openId"
          :conversations="visible"
          @select="select($event.id)"
      /></template>
      <template #thread-header>
        <div v-if="open" class="flex items-center gap-2">
          <h2 class="truncate font-semibold text-highlighted">{{ open.contactName }}</h2>
          <POwnerBadge :owner="open.owner" :name="open.ownerName" />
        </div>
      </template>
      <template #thread>
        <div v-if="open" class="flex h-full min-h-0 flex-col">
          <PHandoffPacketCard
            v-if="open.handoff"
            class="m-3"
            :announce-on-show="false"
            :packet="{
              reason: 'refund',
              summary: 'Customer asked for a refund over $200.',
              customerAsk: 'Refund the second charge for order 1042.',
              attempted: ['Checked the order', 'Offered store credit'],
              suggestedAction: 'Approve the refund.',
            }"
            @take-over="takeOver"
            @hand-back="handBack"
          />
          <div class="min-h-0 flex-1"><PChatThread :messages="open.messages" /></div>
        </div>
        <div v-else class="h-full"><PChatThread :messages="[]" /></div>
      </template>
      <template #composer>
        <PComposer
          v-if="open"
          v-model="draft"
          v-model:mode="mode"
          :owner="open.owner"
          :owner-name="open.ownerName"
          :attachments="attachments"
          @send="send"
          @take-over="takeOver"
          @claim="takeOver"
        />
      </template>
      <template #contact
        ><PContactPanel
          :contact="open ? { id: open.id, name: open.contactName, email: open.email } : undefined"
      /></template>
    </PInboxLayout>
    <PCommandPalette v-model:open="paletteOpen" :groups="palette" />
    <PShortcutSheet v-model:open="shortcutsOpen" />
  </PAppShell>
</template>

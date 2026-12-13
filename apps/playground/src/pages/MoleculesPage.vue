<script setup lang="ts">
import { ref } from 'vue'
import {
  PAiLabel,
  PAlert,
  PAttachmentChip,
  PButton,
  PCannedResponseItem,
  PConnectionBanner,
  PConversationListItem,
  PEmptyState,
  PFormField,
  PHandoffReasonTag,
  PInput,
  PMessageBubble,
  POwnerBadge,
  PPresenceIndicator,
  PSearchField,
  PSlaTimer,
  PTypingIndicator,
  type ConnectionState,
  PBreadcrumb,
  PCard,
  PChatMessage,
  PTabs,
} from '@brewflocktechnologies-ui/ui-kit'
import ShowcaseSection from '../components/ShowcaseSection.vue'
import { ago, canned, conversations, messages, soon } from '../data'

const connections: ConnectionState[] = ['live', 'reconnecting', 'offline']
const connection = ref<ConnectionState>('reconnecting')
const search = ref('')
const email = ref('ada@example')
const removed = ref(false)

const reasons = [
  'refund',
  'complaint',
  'human-requested',
  'low-confidence',
  'policy',
  'other',
] as const
const emptyKinds = [
  'no-conversations',
  'no-messages',
  'no-selection',
  'no-results',
  'error',
] as const
const statuses = ['online', 'busy', 'away', 'offline'] as const
const timers = [
  { label: 'On time', dueAt: soon(45) },
  { label: 'Due soon', dueAt: soon(3) },
  { label: 'Overdue', dueAt: ago(5) },
]

const tabs = [
  { label: 'People', value: 'people' },
  { label: 'Teams', value: 'teams' },
]
const crumbs = [{ label: 'Workspace' }, { label: 'AI Agents' }]
const question = {
  id: 'a',
  role: 'user' as const,
  side: 'left' as const,
  variant: 'outline' as const,
  parts: [{ type: 'text' as const, text: 'Hi' }],
}
const answer = {
  id: 'b',
  role: 'assistant' as const,
  side: 'right' as const,
  variant: 'soft' as const,
  color: 'primary' as const,
  parts: [{ type: 'text' as const, text: 'Hello' }],
}
</script>

<template>
  <ShowcaseSection name="PAiLabel">
    <div class="flex flex-wrap items-center gap-3">
      <PAiLabel />
      <PAiLabel :sources="['Order 1042', 'Refund policy']" :confidence="0.82" />
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PAlert">
    <PAlert
      color="info"
      variant="subtle"
      icon="i-lucide-info"
      title="New version available"
      description="Reload the page to get it."
    />
    <PAlert
      color="warning"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      title="The customer has been waiting for 10 minutes."
    />
    <PAlert
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      title="The message was not sent."
    />
  </ShowcaseSection>

  <ShowcaseSection name="PAttachmentChip">
    <div class="flex flex-wrap items-center gap-2">
      <PAttachmentChip name="invoice-1042.pdf" :bytes="48213" url="#PAttachmentChip" />
      <PAttachmentChip name="photo.jpg" :bytes="2400000" status="uploading" />
      <PAttachmentChip name="video.mov" status="error" />
      <PAttachmentChip v-if="!removed" name="remove-me.txt" removable @remove="removed = true" />
      <PButton v-else variant="link" @click="removed = false">Put it back</PButton>
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PCannedResponseItem">
    <div class="max-w-md">
      <PCannedResponseItem
        v-for="item in canned"
        :key="item.id"
        :title="item.title"
        :preview="item.text"
        :shortcut="item.shortcut"
      />
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PConnectionBanner">
    <div class="flex flex-wrap gap-2">
      <PButton
        v-for="state in connections"
        :key="state"
        color="neutral"
        :variant="connection === state ? 'solid' : 'outline'"
        :aria-pressed="connection === state"
        @click="connection = state"
      >
        {{ state }}
      </PButton>
    </div>
    <PConnectionBanner :state="connection" />
    <p class="text-sm text-muted">When the connection is live, the banner is hidden.</p>
  </ShowcaseSection>

  <ShowcaseSection name="PConversationListItem">
    <div class="max-w-md">
      <PConversationListItem
        v-for="(c, index) in conversations.slice(0, 3)"
        :key="c.id"
        :contact-name="c.contactName"
        :preview="c.preview"
        :last-at="c.lastAt"
        :owner="c.owner"
        :owner-name="c.ownerName"
        :unread="c.unread"
        :sla-due-at="c.slaDueAt"
        :selected="index === 0"
      />
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PEmptyState">
    <div class="grid gap-3 md:grid-cols-2">
      <PEmptyState v-for="kind in emptyKinds" :key="kind" :kind="kind" />
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PFormField">
    <div class="flex max-w-sm flex-col gap-3">
      <PFormField label="Name" help="As the customer sees it.">
        <PInput class="w-full" />
      </PFormField>
      <PFormField label="Email" error="Enter a full email address." required>
        <PInput v-model="email" type="email" class="w-full" />
      </PFormField>
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PHandoffReasonTag">
    <div class="flex flex-wrap items-center gap-2">
      <PHandoffReasonTag v-for="reason in reasons" :key="reason" :reason="reason" />
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PMessageBubble">
    <div class="max-w-2xl">
      <PMessageBubble
        v-for="m in messages"
        :key="m.id"
        :author="m.author"
        :text="m.text"
        :name="m.name"
        :at="m.at"
        :status="m.status"
        :ai="m.ai"
      />
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="POwnerBadge">
    <div class="flex flex-wrap items-center gap-2">
      <POwnerBadge owner="me" />
      <POwnerBadge owner="ai" />
      <POwnerBadge owner="queue" />
      <POwnerBadge owner="teammate" name="Margaret H." />
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PPresenceIndicator">
    <div class="flex flex-wrap items-center gap-4">
      <PPresenceIndicator v-for="s in statuses" :key="s" :status="s" show-label />
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PSearchField">
    <PSearchField
      v-model="search"
      label="Search conversations"
      placeholder="Search"
      class="max-w-sm"
    />
  </ShowcaseSection>

  <ShowcaseSection name="PSlaTimer">
    <div class="flex flex-wrap items-center gap-6">
      <div v-for="timer in timers" :key="timer.label" class="flex items-center gap-2 text-sm">
        <span class="text-muted">{{ timer.label }}</span>
        <PSlaTimer :due-at="timer.dueAt" />
      </div>
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PTypingIndicator">
    <PTypingIndicator name="Ada" />
    <PTypingIndicator />
  </ShowcaseSection>

  <ShowcaseSection name="PBreadcrumb">
    <PBreadcrumb :items="crumbs" />
  </ShowcaseSection>

  <ShowcaseSection name="PCard">
    <PCard>
      <p class="text-sm">Card body</p>
    </PCard>
  </ShowcaseSection>

  <ShowcaseSection name="PChatMessage">
    <PChatMessage v-bind="question" />
    <PChatMessage v-bind="answer" />
  </ShowcaseSection>

  <ShowcaseSection name="PTabs">
    <PTabs :items="tabs" :content="false" />
  </ShowcaseSection>
</template>

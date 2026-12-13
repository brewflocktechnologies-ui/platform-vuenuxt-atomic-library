<script setup lang="ts">
import { ref } from 'vue'
import {
  PAgentStatusMenu,
  PAiDraftPanel,
  PButton,
  PChatThread,
  PCommandPalette,
  PComposer,
  PContactPanel,
  PConversationList,
  PFilterBar,
  PHandoffPacketCard,
  PShortcutSheet,
  type AiDraft,
  type CommandGroup,
  type FilterState,
  type PresenceStatus,
  PModal,
  PNavigationMenu,
  PSlideover,
  PTable,
  PAccountMenu,
  PAuthCard,
  PConversationPanel,
  PConversationQueue,
  PFormDialog,
  PFormField,
  PInboxFilters,
  PInput,
  PNavDrawer,
  PNotificationCenter,
  PSideNav,
  PTopBar,
} from '@brewflocktechnologies-ui/ui-kit'
import ShowcaseSection from '../components/ShowcaseSection.vue'
import {
  accountItems,
  filterGroups,
  navBrand,
  notifications,
  panelMessages,
  queueItems,
  sideItems,
  attachments,
  canned,
  contact,
  conversations,
  messages,
  packet,
} from '../data'

const status = ref<PresenceStatus>('online')
const paletteOpen = ref(false)
const shortcutsOpen = ref(false)
const filters = ref<FilterState>({
  tab: 'all',
  search: '',
  chips: [{ id: 'unread', label: 'Unread' }],
})
const openId = ref('c1')
const reply = ref('')
const mode = ref<'reply' | 'note'>('reply')

const drafts: AiDraft[] = [
  {
    text: 'I have refunded the second charge. It takes 5 days.',
    status: 'ready',
    sources: ['Refund policy'],
    confidence: 0.82,
  },
  { text: 'I have refunded the', status: 'streaming' },
  { text: '', status: 'error' },
]

const groups: CommandGroup[] = [
  {
    id: 'conversations',
    label: 'Conversations',
    items: conversations.map((c) => ({
      id: c.id,
      label: c.contactName,
      icon: 'i-lucide-message-square',
      onSelect: () => (openId.value = c.id),
    })),
  },
  {
    id: 'actions',
    label: 'Actions',
    items: [
      {
        id: 'busy',
        label: 'Set status to busy',
        icon: 'i-lucide-circle-minus',
        onSelect: () => (status.value = 'busy'),
      },
    ],
  },
]

const navItems = [
  { label: 'Inbox', icon: 'i-lucide-inbox', active: true },
  { label: 'Settings', icon: 'i-lucide-settings' },
]
const tableRows = [{ name: 'Alex Morgan', role: 'Admin' }]
const tableColumns = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'role', header: 'Role' },
]

const formOpen = ref(false)
const railCollapsed = ref(false)
const queueSearch = ref('')
const queueSort = ref<'newest' | 'oldest'>('newest')
const queueFilter = ref('all')
</script>

<template>
  <ShowcaseSection name="PAgentStatusMenu">
    <div><PAgentStatusMenu v-model="status" /></div>
  </ShowcaseSection>

  <ShowcaseSection name="PAiDraftPanel">
    <PAiDraftPanel v-for="draft in drafts" :key="draft.status" :draft="draft" />
  </ShowcaseSection>

  <ShowcaseSection name="PChatThread">
    <div class="h-112"><PChatThread :messages="messages" typing="Ada" /></div>
  </ShowcaseSection>

  <ShowcaseSection name="PCommandPalette">
    <div>
      <PButton color="neutral" variant="outline" @click="paletteOpen = true">
        Open the command palette
      </PButton>
    </div>
    <p class="text-sm text-muted">Or press Ctrl+K (Cmd+K on a Mac).</p>
    <PCommandPalette v-model:open="paletteOpen" :groups="groups" />
  </ShowcaseSection>

  <ShowcaseSection name="PComposer">
    <p class="text-sm text-muted">You own the conversation. Type / for saved replies.</p>
    <PComposer
      v-model="reply"
      v-model:mode="mode"
      owner="me"
      :canned="canned"
      :attachments="attachments"
      @send="reply = ''"
    />
    <p class="text-sm text-muted">The AI owns the conversation.</p>
    <PComposer owner="ai" />
  </ShowcaseSection>

  <ShowcaseSection name="PContactPanel">
    <div class="h-96 max-w-sm">
      <PContactPanel :contact="contact">
        <template #history><p class="text-sm">3 earlier conversations.</p></template>
        <template #notes><p class="text-sm">Long-time customer.</p></template>
      </PContactPanel>
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PConversationList">
    <div class="h-80 max-w-md">
      <PConversationList v-model="openId" :conversations="conversations" />
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PFilterBar">
    <div class="max-w-md"><PFilterBar v-model="filters" /></div>
  </ShowcaseSection>

  <ShowcaseSection name="PHandoffPacketCard">
    <div class="max-w-2xl">
      <PHandoffPacketCard :packet="packet" :announce-on-show="false" />
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PShortcutSheet">
    <div>
      <PButton color="neutral" variant="outline" @click="shortcutsOpen = true">
        Open the shortcut list
      </PButton>
    </div>
    <p class="text-sm text-muted">Or press the ? key.</p>
    <PShortcutSheet v-model:open="shortcutsOpen" />
  </ShowcaseSection>

  <ShowcaseSection name="PModal">
    <PModal title="Create agent" description="Add an assistant to your workspace.">
      <PButton color="neutral" variant="outline">Open modal</PButton>
    </PModal>
  </ShowcaseSection>

  <ShowcaseSection name="PNavigationMenu">
    <PNavigationMenu orientation="vertical" :items="navItems" aria-label="Example navigation" />
  </ShowcaseSection>

  <ShowcaseSection name="PSlideover">
    <PSlideover title="Details" description="Extra information.">
      <PButton color="neutral" variant="outline">Open slideover</PButton>
    </PSlideover>
  </ShowcaseSection>

  <ShowcaseSection name="PTable">
    <PTable :data="tableRows" :columns="tableColumns" />
  </ShowcaseSection>

  <ShowcaseSection name="PAccountMenu">
    <div>
      <PAccountMenu
        name="Ada Lovelace"
        detail="ada@example.com"
        status="online"
        :items="accountItems"
      />
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PAuthCard">
    <PAuthCard
      mark="A"
      title="Welcome back"
      lead="Log in to your workspace."
      submit-label="Log in"
      divider-label="or continue with"
      :providers="['Google', 'Microsoft']"
      switch-prompt="New here?"
      switch-label="Create an account"
      switch-to="/organisms"
      show-options
    />
  </ShowcaseSection>

  <ShowcaseSection name="PConversationPanel">
    <div class="flex h-96 flex-col">
      <PConversationPanel
        thread-id="c1"
        name="Ada Lovelace"
        subtitle="Billing question"
        :messages="panelMessages"
      />
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PConversationQueue">
    <div class="flex h-96 max-w-sm flex-col">
      <PConversationQueue
        v-model:search="queueSearch"
        v-model:sort="queueSort"
        title="All conversations"
        :count="queueItems.length"
        :items="queueItems"
        selected-id="c1"
        empty-text="No conversations match."
      />
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PFormDialog">
    <div>
      <PButton color="neutral" variant="outline" @click="formOpen = true">Open the form</PButton>
    </div>
    <PFormDialog
      v-model:open="formOpen"
      title="Create agent"
      description="Add an assistant to your workspace."
      submit-label="Create agent"
      @submit="formOpen = false"
    >
      <PFormField label="Name"><PInput class="w-full" /></PFormField>
    </PFormDialog>
  </ShowcaseSection>

  <ShowcaseSection name="PInboxFilters">
    <div class="max-w-60">
      <PInboxFilters v-model="queueFilter" :groups="filterGroups" />
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PNavDrawer">
    <div>
      <PNavDrawer title="Menu" description="Where to go.">
        <PSideNav :brand="navBrand" :items="sideItems" label="Drawer example" drawer />
      </PNavDrawer>
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PNotificationCenter">
    <div><PNotificationCenter :items="notifications" /></div>
  </ShowcaseSection>

  <ShowcaseSection name="PSideNav">
    <div class="flex h-96">
      <PSideNav
        :brand="navBrand"
        :items="sideItems"
        label="Sidebar example"
        section-label="Workspace"
        :collapsed="railCollapsed"
        @toggle="railCollapsed = !railCollapsed"
      />
    </div>
  </ShowcaseSection>

  <ShowcaseSection name="PTopBar">
    <PTopBar :crumbs="[{ label: 'Workspace', to: '/organisms' }, { label: 'Inbox' }]" />
  </ShowcaseSection>
</template>

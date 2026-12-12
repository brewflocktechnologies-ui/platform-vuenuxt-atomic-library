import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { PAppShell } from '../AppShell'
import { PChatThread, PComposer, PContactPanel, PConversationList } from '../../organisms'
import { POwnerBadge } from '../../molecules/OwnerBadge'
import { PInboxLayout } from './index'

const meta = {
  title: 'Components/Templates/InboxLayout',
  component: PInboxLayout,
  tags: ['autodocs', 'lifecycle:beta'],
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj

const at = (m: number) => new Date(Date.now() - m * 60_000)

export const Default: Story = {
  render: () => ({
    components: {
      PAppShell,
      PInboxLayout,
      PConversationList,
      PChatThread,
      PComposer,
      PContactPanel,
      POwnerBadge,
    },
    setup: () => ({
      open: ref('c1'),
      contactOpen: ref(false),
      text: ref(''),
      mode: ref<'reply' | 'note'>('reply'),
      conversations: [
        {
          id: 'c1',
          contactName: 'Ada Lovelace',
          preview: 'I was charged twice',
          lastAt: at(3),
          owner: 'me' as const,
          unread: 2,
        },
        {
          id: 'c2',
          contactName: 'Grace Hopper',
          preview: 'Where is my order?',
          lastAt: at(9),
          owner: 'ai' as const,
        },
        {
          id: 'c3',
          contactName: 'Alan Turing',
          preview: 'Can I change my address?',
          lastAt: at(22),
          owner: 'queue' as const,
        },
      ],
      messages: [
        {
          id: '1',
          author: 'customer' as const,
          name: 'Ada',
          text: 'Hi, I was charged twice for order 1042.',
          at: at(6),
        },
        {
          id: '2',
          author: 'agent' as const,
          text: 'Let me look at that for you.',
          at: at(4),
          status: 'read' as const,
        },
      ],
      contact: {
        id: '1',
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        attributes: { Plan: 'Pro' },
      },
    }),
    template: `<PAppShell :brand="{ name: 'Acme Support' }">
      <PInboxLayout selected v-model:contact-open="contactOpen">
        <template #list><PConversationList v-model="open" :conversations="conversations" /></template>
        <template #thread-header><div class="flex items-center gap-2"><h2 class="font-semibold text-highlighted">Ada Lovelace</h2><POwnerBadge owner="me" /></div></template>
        <template #thread><PChatThread :messages="messages" /></template>
        <template #composer><PComposer v-model="text" v-model:mode="mode" /></template>
        <template #contact><PContactPanel :contact="contact" /></template>
      </PInboxLayout>
    </PAppShell>`,
  }),
}

import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import type { ConversationSummary } from '../../types'
import { PConversationList } from './index'

const meta = {
  title: 'Components/Organisms/ConversationList',
  component: PConversationList as never,
  tags: ['autodocs', 'lifecycle:beta'],
  decorators: [
    () => ({
      template: '<div class="h-[32rem] max-w-md rounded-md border border-default"><story /></div>',
    }),
  ],
} satisfies Meta

export default meta
type Story = StoryObj

const make = (n: number): ConversationSummary[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `c${i}`,
    contactName: `Customer ${i + 1}`,
    preview: 'Where is my order? It was due on Monday.',
    lastAt: new Date(Date.now() - (i + 1) * 90_000),
    owner: (['ai', 'queue', 'me', 'teammate'] as const)[i % 4]!,
    ownerName: i % 4 === 3 ? 'Grace H.' : undefined,
    unread: i % 5 === 0 ? (i % 3) + 1 : 0,
    slaDueAt: i % 6 === 2 ? new Date(Date.now() + 3 * 60_000) : undefined,
  }))

const list = (n: number, state?: 'ready' | 'loading' | 'empty' | 'error'): Story => ({
  render: () => ({
    components: { PConversationList },
    setup: () => ({ conversations: make(n), open: ref<string>('c1'), state }),
    template: '<PConversationList v-model="open" :conversations="conversations" :state="state" />',
  }),
})

export const Default: Story = list(14)
export const Loading: Story = list(0, 'loading')
export const Empty: Story = list(0, 'empty')
export const Error: Story = list(0, 'error')
export const ThousandConversations: Story = list(1000)

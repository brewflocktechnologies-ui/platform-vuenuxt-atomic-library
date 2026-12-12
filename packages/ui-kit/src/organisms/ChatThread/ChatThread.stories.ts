import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { ChatMessage } from '../../types'
import { PChatThread } from './index'

const meta = {
  title: 'Components/Organisms/ChatThread',
  component: PChatThread as never,
  tags: ['autodocs', 'lifecycle:beta'],
  decorators: [
    () => ({
      template: '<div class="h-[28rem] max-w-xl rounded-md border border-default"><story /></div>',
    }),
  ],
} satisfies Meta

export default meta
type Story = StoryObj

const t = (minutesAgo: number) => new Date(Date.now() - minutesAgo * 60_000)

const sample: ChatMessage[] = [
  {
    id: '1',
    author: 'customer',
    name: 'Ada',
    text: 'Hi, I was charged twice for order 1042.',
    at: t(30),
  },
  {
    id: '2',
    author: 'ai',
    text: 'I can see two charges. Let me pass you to a person who can refund the second one.',
    at: t(29),
    ai: { sources: ['Order 1042'], confidence: 0.82 },
  },
  { id: '3', author: 'system', text: 'Conversation handed to you by AI', at: t(28) },
  { id: '4', author: 'note', text: 'Customer has had three refunds this month.', at: t(27) },
  {
    id: '5',
    author: 'agent',
    text: 'I have refunded the second charge. It will arrive in 5 working days.',
    at: t(20),
    status: 'read',
  },
  { id: '6', author: 'customer', name: 'Ada', text: 'Thank you!', at: t(2) },
]

const thread = (args: Record<string, unknown>): Story => ({
  render: () => ({
    components: { PChatThread },
    setup: () => ({ args }),
    template: '<PChatThread v-bind="args" />',
  }),
})

export const Default: Story = thread({ messages: sample })
export const WithTyping: Story = thread({ messages: sample, typing: 'Ada' })
export const Loading: Story = thread({ messages: [], state: 'loading' })
export const Empty: Story = thread({ messages: [], state: 'empty' })
export const Error: Story = thread({ messages: [], state: 'error' })
export const OverTwoDays: Story = thread({
  messages: sample.map((m, i) => ({
    ...m,
    at: new Date(Date.now() - (i < 3 ? 26 * 3600_000 : 60_000 * (6 - i))),
  })),
})

/** Performance story: a long conversation must open and scroll without long tasks. */
export const FiveHundredMessages: Story = thread({
  messages: Array.from({ length: 500 }, (_, i) => ({
    id: String(i),
    author: (['customer', 'agent', 'ai'] as const)[i % 3]!,
    text: `Message number ${i + 1}. `.repeat(3),
    at: new Date(Date.now() - (500 - i) * 60_000),
  })),
})

import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PMessageBubble } from './index'

const meta = {
  title: 'Components/Molecules/MessageBubble',
  component: PMessageBubble,
  tags: ['autodocs', 'lifecycle:beta'],
  args: { author: 'customer', text: 'Hi, I was charged twice for my order.' },
} satisfies Meta<typeof PMessageBubble>

export default meta
type Story = StoryObj<typeof meta>

const render: Story['render'] = (args) => ({
  components: { PMessageBubble },
  setup: () => ({ args }),
  template: '<PMessageBubble v-bind="args" />',
})

export const Customer: Story = { render }
export const Ai: Story = {
  render,
  args: {
    author: 'ai',
    text: 'I can see two charges. Refunds take 5 working days.',
    ai: { sources: ['Refund policy'], confidence: 0.82 },
  },
}
export const Agent: Story = {
  render,
  args: {
    author: 'agent',
    text: 'I have refunded the second charge.',
    status: 'delivered',
    at: '2026-12-14T09:55:00Z',
  },
}
export const System: Story = {
  render,
  args: { author: 'system', text: 'Conversation handed to you by AI' },
}
export const Note: Story = {
  render,
  args: { author: 'note', text: 'Customer has had three refunds this month.' },
}
export const LongText: Story = {
  render,
  args: { text: 'A very long message from a customer that keeps going. '.repeat(12) },
}

export const Conversation: Story = {
  render: () => ({
    components: { PMessageBubble },
    template: `<div class="flex max-w-xl flex-col gap-3">
      <PMessageBubble author="customer" text="Hi, I was charged twice." at="2026-12-14T09:50:00Z" />
      <PMessageBubble author="ai" text="I can see two charges. I am passing you to a person." :ai="{ sources: ['Order 1042'] }" />
      <PMessageBubble author="system" text="Conversation handed to you by AI" />
      <PMessageBubble author="note" text="VIP customer." />
      <PMessageBubble author="agent" text="I have refunded the second charge." status="read" at="2026-12-14T09:55:00Z" />
    </div>`,
  }),
}

import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PConversationQueue } from './index'

const meta = {
  title: 'Components/Organisms/ConversationQueue',
  component: PConversationQueue,
  tags: ['autodocs', 'lifecycle:alpha', 'visual'],
  args: {
    title: 'All open',
    count: 2,
    selectedId: 'sarah',
    emptyText: 'No conversations here',
    items: [
      {
        id: 'sarah',
        to: '/inbox/sarah',
        name: 'Sarah',
        age: '2m',
        preview: 'I want to talk to a person',
        status: 'AI answering',
        strong: true,
      },
      {
        id: 'david',
        to: '/inbox/david',
        name: 'David',
        age: '8m',
        preview: 'Can you check my invoice?',
        status: 'Waiting',
        tone: 'warning',
      },
    ],
  },
} satisfies Meta<typeof PConversationQueue>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PConversationQueue },
    setup: () => ({ args }),
    template: `<div class="flex h-96 w-80 flex-col"><PConversationQueue v-bind="args" /></div>`,
  }),
}

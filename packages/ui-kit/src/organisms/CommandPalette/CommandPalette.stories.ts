import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { PCommandPalette } from './index'

const meta = {
  title: 'Components/Organisms/CommandPalette',
  component: PCommandPalette as never,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta

export default meta
type Story = StoryObj

const noop = () => undefined
const groups = [
  {
    id: 'conversations',
    label: 'Conversations',
    items: [
      {
        id: 'c1',
        label: 'Ada Lovelace',
        suffix: 'Charged twice',
        icon: 'i-lucide-message-square',
        onSelect: noop,
      },
      {
        id: 'c2',
        label: 'Grace Hopper',
        suffix: 'Where is my order?',
        icon: 'i-lucide-message-square',
        onSelect: noop,
      },
    ],
  },
  {
    id: 'actions',
    label: 'Actions',
    items: [
      { id: 'take', label: 'Take over', icon: 'i-lucide-hand', onSelect: noop },
      { id: 'note', label: 'Add a private note', icon: 'i-lucide-lock', onSelect: noop },
    ],
  },
  {
    id: 'canned',
    label: 'Saved replies',
    items: [
      { id: 'refund', label: 'Refund policy', icon: 'i-lucide-message-circle', onSelect: noop },
    ],
  },
]

export const Open: Story = {
  render: () => ({
    components: { PCommandPalette },
    setup: () => ({
      open: ref(true),
      groups,
      recent: [{ id: 'r', label: 'Ada Lovelace', icon: 'i-lucide-history', onSelect: noop }],
    }),
    template:
      '<div><p class="text-sm text-muted">Press Ctrl or Cmd + K to open</p><PCommandPalette v-model:open="open" :groups="groups" :recent="recent" /></div>',
  }),
}

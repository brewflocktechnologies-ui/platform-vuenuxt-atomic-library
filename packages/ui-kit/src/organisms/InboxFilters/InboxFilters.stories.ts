import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PInboxFilters } from './index'

const meta = {
  title: 'Components/Organisms/InboxFilters',
  component: PInboxFilters,
  tags: ['autodocs', 'lifecycle:alpha', 'visual'],
  args: {
    modelValue: 'open',
    heading: 'Inbox',
    groups: [
      {
        rows: [
          { id: 'open', label: 'All open', count: 3, strong: true },
          { id: 'mine', label: 'Your inbox', count: 1 },
        ],
      },
      { label: 'CHANNELS', rows: [{ id: 'web', label: 'Web chat', count: 3 }] },
    ],
  },
} satisfies Meta<typeof PInboxFilters>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PInboxFilters },
    setup: () => ({ args }),
    template: `<div class="w-56"><PInboxFilters v-bind="args" /></div>`,
  }),
}

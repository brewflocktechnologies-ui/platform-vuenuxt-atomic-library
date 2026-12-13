import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PNotificationCenter } from './index'

const meta = {
  title: 'Components/Organisms/NotificationCenter',
  component: PNotificationCenter,
  tags: ['autodocs', 'lifecycle:alpha', 'visual'],
  args: {
    items: [
      { id: '1', title: 'New handoff from Sarah', detail: '2m ago · Inbox', unread: true },
      { id: '2', title: 'Weekly report is ready', detail: '1h ago · Analytics' },
    ],
  },
} satisfies Meta<typeof PNotificationCenter>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PNotificationCenter },
    setup: () => ({ args }),
    template: `<div class="flex h-96 w-96 items-start justify-end"><PNotificationCenter v-bind="args" /></div>`,
  }),
}

import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PPresenceIndicator } from './index'

const meta = {
  title: 'Components/Molecules/PresenceIndicator',
  component: PPresenceIndicator,
  tags: ['autodocs', 'lifecycle:beta'],
  args: { status: 'online' },
} satisfies Meta<typeof PPresenceIndicator>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PPresenceIndicator },
    setup: () => ({ args }),
    template: '<PPresenceIndicator v-bind="args" />',
  }),
}

export const AllStatuses: Story = {
  render: () => ({
    components: { PPresenceIndicator },
    template: `<div class="flex flex-wrap items-center gap-4">
      <PPresenceIndicator status="online" show-label /><PPresenceIndicator status="busy" show-label />
      <PPresenceIndicator status="away" show-label /><PPresenceIndicator status="offline" show-label />
    </div>`,
  }),
}

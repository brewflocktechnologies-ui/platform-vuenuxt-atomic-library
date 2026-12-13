import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PPresenceToggle } from './index'

const meta = {
  title: 'Components/Molecules/PresenceToggle',
  component: PPresenceToggle,
  tags: ['autodocs', 'lifecycle:alpha', 'visual'],
  args: { status: 'online' },
} satisfies Meta<typeof PPresenceToggle>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PPresenceToggle },
    setup: () => ({ args }),
    template: `<PPresenceToggle v-bind="args" />`,
  }),
}

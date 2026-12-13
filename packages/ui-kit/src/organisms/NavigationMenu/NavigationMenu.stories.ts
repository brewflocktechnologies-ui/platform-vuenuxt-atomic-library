import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PNavigationMenu } from './index'

const meta = {
  title: 'Components/Organisms/NavigationMenu',
  component: PNavigationMenu as never,
  tags: ['autodocs', 'lifecycle:alpha'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: {
    orientation: 'vertical',
    items: [
      { label: 'Inbox', icon: 'i-lucide-inbox', active: true },
      { label: 'Settings', icon: 'i-lucide-settings' },
    ],
  },
  render: (args) => ({
    components: { PNavigationMenu },
    setup: () => ({ args }),
    template: '<PNavigationMenu v-bind="args" />',
  }),
}

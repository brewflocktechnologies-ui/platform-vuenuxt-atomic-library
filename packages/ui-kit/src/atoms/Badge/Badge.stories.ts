import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PBadge } from './index'

const meta = {
  title: 'Components/Atoms/Badge',
  component: PBadge as never,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: {},
  render: (args) => ({
    components: { PBadge },
    setup: () => ({ args }),
    template: '<PBadge v-bind="args">Badge</PBadge>',
  }),
}

export const Subtle: Story = {
  args: { color: 'info', variant: 'subtle' },
  render: (args) => ({
    components: { PBadge },
    setup: () => ({ args }),
    template: '<PBadge v-bind="args">Badge</PBadge>',
  }),
}

export const WithIcon: Story = {
  args: { color: 'info', variant: 'subtle', icon: 'i-lucide-bot' },
  render: (args) => ({
    components: { PBadge },
    setup: () => ({ args }),
    template: '<PBadge v-bind="args">Badge</PBadge>',
  }),
}

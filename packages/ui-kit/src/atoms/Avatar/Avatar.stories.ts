import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PAvatar } from './index'

const meta = {
  title: 'Components/Atoms/Avatar',
  component: PAvatar as never,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Initials: Story = {
  args: { alt: 'Ada Lovelace' },
  render: (args) => ({
    components: { PAvatar },
    setup: () => ({ args }),
    template: '<PAvatar v-bind="args" />',
  }),
}

export const Icon: Story = {
  args: { icon: 'i-lucide-user' },
  render: (args) => ({
    components: { PAvatar },
    setup: () => ({ args }),
    template: '<PAvatar v-bind="args" />',
  }),
}

export const Large: Story = {
  args: { alt: 'Grace Hopper', size: 'xl' },
  render: (args) => ({
    components: { PAvatar },
    setup: () => ({ args }),
    template: '<PAvatar v-bind="args" />',
  }),
}

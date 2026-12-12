import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PIcon } from './index'

const meta = {
  title: 'Components/Atoms/Icon',
  component: PIcon as never,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: { name: 'i-lucide-send' },
  render: (args) => ({
    components: { PIcon },
    setup: () => ({ args }),
    template: '<PIcon v-bind="args" />',
  }),
}

export const Large: Story = {
  args: { name: 'i-lucide-inbox', class: 'size-10' },
  render: (args) => ({
    components: { PIcon },
    setup: () => ({ args }),
    template: '<PIcon v-bind="args" />',
  }),
}

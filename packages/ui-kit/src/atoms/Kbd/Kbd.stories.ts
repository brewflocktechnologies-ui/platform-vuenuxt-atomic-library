import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PKbd } from './index'

const meta = {
  title: 'Components/Atoms/Kbd',
  component: PKbd as never,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: { value: 'K' },
  render: (args) => ({
    components: { PKbd },
    setup: () => ({ args }),
    template: '<PKbd v-bind="args" />',
  }),
}

export const Modifier: Story = {
  args: { value: 'meta' },
  render: (args) => ({
    components: { PKbd },
    setup: () => ({ args }),
    template: '<PKbd v-bind="args" />',
  }),
}

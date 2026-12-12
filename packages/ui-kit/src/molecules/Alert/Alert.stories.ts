import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PAlert } from './index'

const meta = {
  title: 'Components/Molecules/Alert',
  component: PAlert as never,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: { title: 'Heads up', description: 'Something needs attention.', icon: 'i-lucide-info' },
  render: (args) => ({
    components: { PAlert },
    setup: () => ({ args }),
    template: '<PAlert v-bind="args" />',
  }),
}

export const Warning: Story = {
  args: { title: 'Reply due soon', color: 'warning', variant: 'subtle', icon: 'i-lucide-clock' },
  render: (args) => ({
    components: { PAlert },
    setup: () => ({ args }),
    template: '<PAlert v-bind="args" />',
  }),
}

export const Error: Story = {
  args: {
    title: 'Message not sent',
    description: 'Check your connection and try again.',
    color: 'error',
    variant: 'subtle',
    icon: 'i-lucide-circle-alert',
  },
  render: (args) => ({
    components: { PAlert },
    setup: () => ({ args }),
    template: '<PAlert v-bind="args" />',
  }),
}

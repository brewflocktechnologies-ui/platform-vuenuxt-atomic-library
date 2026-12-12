import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PInput } from './index'

const meta = {
  title: 'Components/Atoms/Input',
  component: PInput as never,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: { placeholder: 'Search' },
  render: (args) => ({
    components: { PInput },
    setup: () => ({ args }),
    template: '<PInput v-bind="args" />',
  }),
}

export const WithIcon: Story = {
  args: { placeholder: 'Search', icon: 'i-lucide-search' },
  render: (args) => ({
    components: { PInput },
    setup: () => ({ args }),
    template: '<PInput v-bind="args" />',
  }),
}

export const Disabled: Story = {
  args: { placeholder: 'Search', disabled: true },
  render: (args) => ({
    components: { PInput },
    setup: () => ({ args }),
    template: '<PInput v-bind="args" />',
  }),
}

import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PButton } from './index'

const meta = {
  title: 'Components/Atoms/Button',
  component: PButton as never,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: { color: 'primary' },
  render: (args) => ({
    components: { PButton },
    setup: () => ({ args }),
    template: '<PButton v-bind="args">Label</PButton>',
  }),
}

export const Outline: Story = {
  args: { variant: 'outline', color: 'neutral' },
  render: (args) => ({
    components: { PButton },
    setup: () => ({ args }),
    template: '<PButton v-bind="args">Label</PButton>',
  }),
}

export const Loading: Story = {
  args: { loading: true },
  render: (args) => ({
    components: { PButton },
    setup: () => ({ args }),
    template: '<PButton v-bind="args">Label</PButton>',
  }),
}

export const WithIcon: Story = {
  args: { icon: 'i-lucide-send' },
  render: (args) => ({
    components: { PButton },
    setup: () => ({ args }),
    template: '<PButton v-bind="args">Label</PButton>',
  }),
}

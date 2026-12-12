import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PSelect } from './index'

const meta = {
  title: 'Components/Atoms/Select',
  component: PSelect as never,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: { items: ['Alpha', 'Beta', 'Gamma'], placeholder: 'Pick one' },
  render: (args) => ({
    components: { PSelect },
    setup: () => ({ args }),
    template: '<PSelect v-bind="args" />',
  }),
}

export const Selected: Story = {
  args: { items: ['Alpha', 'Beta', 'Gamma'], modelValue: 'Beta' },
  render: (args) => ({
    components: { PSelect },
    setup: () => ({ args }),
    template: '<PSelect v-bind="args" />',
  }),
}

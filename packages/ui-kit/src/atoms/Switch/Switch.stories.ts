import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PSwitch } from './index'

const meta = {
  title: 'Components/Atoms/Switch',
  component: PSwitch as never,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: { label: 'Notifications' },
  render: (args) => ({
    components: { PSwitch },
    setup: () => ({ args }),
    template: '<PSwitch v-bind="args" />',
  }),
}

export const On: Story = {
  args: { label: 'Notifications', modelValue: true },
  render: (args) => ({
    components: { PSwitch },
    setup: () => ({ args }),
    template: '<PSwitch v-bind="args" />',
  }),
}

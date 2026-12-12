import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PFormField } from './index'

const meta = {
  title: 'Components/Molecules/FormField',
  component: PFormField as never,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: { label: 'Email' },
  render: (args) => ({
    components: { PFormField },
    setup: () => ({ args }),
    template: '<PFormField v-bind="args">Control</PFormField>',
  }),
}

export const WithError: Story = {
  args: { label: 'Name', error: 'Name is required' },
  render: (args) => ({
    components: { PFormField },
    setup: () => ({ args }),
    template: '<PFormField v-bind="args">Control</PFormField>',
  }),
}

export const WithHelp: Story = {
  args: { label: 'Email', description: 'We reply to this address', required: true },
  render: (args) => ({
    components: { PFormField },
    setup: () => ({ args }),
    template: '<PFormField v-bind="args">Control</PFormField>',
  }),
}

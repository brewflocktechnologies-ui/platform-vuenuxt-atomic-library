import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PTextarea } from './index'

const meta = {
  title: 'Components/Atoms/Textarea',
  component: PTextarea as never,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: { 'aria-label': 'Note', placeholder: 'Write a note', rows: 3 },
  render: (args) => ({
    components: { PTextarea },
    setup: () => ({ args }),
    template: '<PTextarea v-bind="args" />',
  }),
}

export const Autoresize: Story = {
  args: { 'aria-label': 'Note', autoresize: true, modelValue: 'Grows as you type' },
  render: (args) => ({
    components: { PTextarea },
    setup: () => ({ args }),
    template: '<PTextarea v-bind="args" />',
  }),
}

import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PCheckbox } from './index'

const meta = {
  title: 'Components/Atoms/Checkbox',
  component: PCheckbox as never,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: { label: 'Accept' },
  render: (args) => ({
    components: { PCheckbox },
    setup: () => ({ args }),
    template: '<PCheckbox v-bind="args" />',
  }),
}

export const Checked: Story = {
  args: { label: 'Accept', modelValue: true },
  render: (args) => ({
    components: { PCheckbox },
    setup: () => ({ args }),
    template: '<PCheckbox v-bind="args" />',
  }),
}

export const Indeterminate: Story = {
  args: { label: 'Some selected', modelValue: 'indeterminate' },
  render: (args) => ({
    components: { PCheckbox },
    setup: () => ({ args }),
    template: '<PCheckbox v-bind="args" />',
  }),
}

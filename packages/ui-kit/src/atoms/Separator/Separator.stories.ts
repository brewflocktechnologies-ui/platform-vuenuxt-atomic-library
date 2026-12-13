import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PSeparator } from './index'

const meta = {
  title: 'Components/Atoms/Separator',
  component: PSeparator as never,
  tags: ['autodocs', 'lifecycle:alpha'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: {},
  render: (args) => ({
    components: { PSeparator },
    setup: () => ({ args }),
    template: '<PSeparator v-bind="args" />',
  }),
}

export const WithLabel: Story = {
  args: { label: 'Or log in with' },
  render: (args) => ({
    components: { PSeparator },
    setup: () => ({ args }),
    template: '<PSeparator v-bind="args" />',
  }),
}

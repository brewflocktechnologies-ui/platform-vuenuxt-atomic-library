import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PSkeleton } from './index'

const meta = {
  title: 'Components/Atoms/Skeleton',
  component: PSkeleton as never,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Line: Story = {
  args: { class: 'h-4 w-48' },
  render: (args) => ({
    components: { PSkeleton },
    setup: () => ({ args }),
    template: '<PSkeleton v-bind="args" />',
  }),
}

export const Circle: Story = {
  args: { class: 'size-10 rounded-full' },
  render: (args) => ({
    components: { PSkeleton },
    setup: () => ({ args }),
    template: '<PSkeleton v-bind="args" />',
  }),
}

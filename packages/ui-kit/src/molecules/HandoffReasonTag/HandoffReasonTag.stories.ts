import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PHandoffReasonTag } from './index'

const meta = {
  title: 'Components/Molecules/HandoffReasonTag',
  component: PHandoffReasonTag,
  tags: ['autodocs', 'lifecycle:beta'],
  args: { reason: 'refund' },
} satisfies Meta<typeof PHandoffReasonTag>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PHandoffReasonTag },
    setup: () => ({ args }),
    template: '<PHandoffReasonTag v-bind="args" />',
  }),
}

export const AllReasons: Story = {
  render: () => ({
    components: { PHandoffReasonTag },
    template: `<div class="flex flex-wrap gap-2">
      <PHandoffReasonTag v-for="r in ['refund','complaint','human-requested','low-confidence','policy','other']" :key="r" :reason="r" />
    </div>`,
  }),
}

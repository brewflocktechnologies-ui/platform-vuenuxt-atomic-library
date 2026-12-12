import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PStatusDot } from './index'

const meta = {
  title: 'Components/Atoms/StatusDot',
  component: PStatusDot,
  tags: ['autodocs', 'lifecycle:beta'],
  args: { label: 'Online', color: 'success' },
} satisfies Meta<typeof PStatusDot>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PStatusDot },
    setup: () => ({ args }),
    template: '<PStatusDot v-bind="args" />',
  }),
}

export const AllColors: Story = {
  render: () => ({
    components: { PStatusDot },
    template: `<div class="flex items-center gap-4">
      <span v-for="c in ['primary','secondary','success','info','warning','error','neutral']" :key="c" class="flex items-center gap-1 text-sm">
        <PStatusDot :color="c" :label="c" size="lg" />{{ c }}
      </span>
    </div>`,
  }),
}

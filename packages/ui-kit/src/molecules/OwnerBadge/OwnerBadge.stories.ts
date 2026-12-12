import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { POwnerBadge } from './index'

const meta = {
  title: 'Components/Molecules/OwnerBadge',
  component: POwnerBadge,
  tags: ['autodocs', 'lifecycle:beta'],
  args: { owner: 'ai' },
} satisfies Meta<typeof POwnerBadge>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { POwnerBadge },
    setup: () => ({ args }),
    template: '<POwnerBadge v-bind="args" />',
  }),
}

export const AllOwners: Story = {
  render: () => ({
    components: { POwnerBadge },
    template: `<div class="flex flex-wrap items-center gap-3">
      <POwnerBadge owner="ai" /><POwnerBadge owner="queue" /><POwnerBadge owner="me" /><POwnerBadge owner="teammate" name="Ada Lovelace" />
    </div>`,
  }),
}

/** The grayscale review test: can you still tell the owner when colour is removed? */
export const Grayscale: Story = {
  render: () => ({
    components: { POwnerBadge },
    template: `<div class="flex flex-wrap items-center gap-3 grayscale" data-testid="grayscale">
      <POwnerBadge owner="ai" /><POwnerBadge owner="queue" /><POwnerBadge owner="me" /><POwnerBadge owner="teammate" />
    </div>`,
  }),
}

import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PEmptyState } from './index'

const meta = {
  title: 'Components/Molecules/EmptyState',
  component: PEmptyState,
  tags: ['autodocs', 'lifecycle:beta'],
  args: { kind: 'no-conversations' },
} satisfies Meta<typeof PEmptyState>

export default meta
type Story = StoryObj<typeof meta>

const render: Story['render'] = (args) => ({
  components: { PEmptyState },
  setup: () => ({ args }),
  template: '<PEmptyState v-bind="args" />',
})

export const NoConversations: Story = { render }
export const NoSelection: Story = { render, args: { kind: 'no-selection' } }
export const NoResults: Story = { render, args: { kind: 'no-results' } }
export const ErrorWithRetry: Story = {
  render: () => ({
    components: { PEmptyState },
    template:
      '<PEmptyState kind="error"><template #actions><PButton label="Try again" color="neutral" variant="outline" /></template></PEmptyState>',
  }),
}

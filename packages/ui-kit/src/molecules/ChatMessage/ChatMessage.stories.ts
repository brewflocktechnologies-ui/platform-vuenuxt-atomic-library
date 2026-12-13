import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PChatMessage } from './index'

const meta = {
  title: 'Components/Molecules/ChatMessage',
  component: PChatMessage as never,
  tags: ['autodocs', 'lifecycle:alpha'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: { id: 'm1', role: 'user', parts: [{ type: 'text', text: 'Hello' }] },
  render: (args) => ({
    components: { PChatMessage },
    setup: () => ({ args }),
    template: '<PChatMessage v-bind="args" />',
  }),
}

import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PCannedResponseItem } from './index'

const meta = {
  title: 'Components/Molecules/CannedResponseItem',
  component: PCannedResponseItem,
  tags: ['autodocs', 'lifecycle:beta'],
  args: { title: 'Refund policy', preview: 'Refunds take 5 working days to reach your account.' },
  decorators: [() => ({ template: '<div class="max-w-md"><story /></div>' })],
} satisfies Meta<typeof PCannedResponseItem>

export default meta
type Story = StoryObj<typeof meta>

const render: Story['render'] = (args) => ({
  components: { PCannedResponseItem },
  setup: () => ({ args }),
  template: '<PCannedResponseItem v-bind="args" />',
})

export const Default: Story = { render }
export const WithShortcut: Story = { render, args: { shortcut: ['/', 'refund'] } }
export const LongText: Story = {
  render,
  args: {
    title: 'A canned response with a very long title that keeps going',
    preview: 'A very long reply text. '.repeat(20),
  },
}

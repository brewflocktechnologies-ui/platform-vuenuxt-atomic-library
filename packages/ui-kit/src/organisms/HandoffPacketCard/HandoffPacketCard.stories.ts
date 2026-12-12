import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { HandoffPacket } from '../../types'
import { PHandoffPacketCard } from './index'

const meta = {
  title: 'Components/Organisms/HandoffPacketCard',
  component: PHandoffPacketCard as never,
  tags: ['autodocs', 'lifecycle:beta'],
  decorators: [() => ({ template: '<div class="max-w-xl"><story /></div>' })],
} satisfies Meta

export default meta
type Story = StoryObj

const card = (packet: HandoffPacket): Story => ({
  render: () => ({
    components: { PHandoffPacketCard },
    setup: () => ({ packet }),
    template: '<PHandoffPacketCard :packet="packet" :announce-on-show="false" />',
  }),
})

export const Refund: Story = card({
  reason: 'refund',
  summary: 'Customer asked for a refund over $200.',
  customerAsk: 'Refund the second charge for order 1042.',
  attempted: ['Checked the order', 'Offered store credit'],
  suggestedAction: 'Approve the refund and tell the customer it takes 5 working days.',
  slaDueAt: new Date(Date.now() + 8 * 60_000),
})
export const Minimal: Story = card({
  reason: 'low-confidence',
  summary: 'The AI was not sure how to answer.',
})
export const Overdue: Story = card({
  reason: 'complaint',
  summary: 'Customer is unhappy with a late delivery.',
  slaDueAt: new Date(Date.now() - 4 * 60_000),
})

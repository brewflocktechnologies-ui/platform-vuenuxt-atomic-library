import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import {
  PAlert,
  PChatThread,
  PComposer,
  PHandoffPacketCard,
} from '@brewflocktechnologies-ui/ui-kit'

/** Pattern: handoff. The escalation alert, the packet, taking over, and handing back with an instruction. */
const meta = {
  title: 'Patterns/Handoff',
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
} satisfies Meta
export default meta
type Story = StoryObj

export const EscalationToTakeOver: Story = {
  render: () => ({
    components: { PAlert, PHandoffPacketCard, PChatThread, PComposer },
    setup: () => ({
      owner: ref<'ai' | 'me'>('ai'),
      text: ref(''),
      mode: ref<'reply' | 'note'>('reply'),
      packet: {
        reason: 'refund' as const,
        summary: 'Customer asked for a refund over $200.',
        customerAsk: 'Refund the second charge for order 1042.',
        attempted: ['Checked the order', 'Offered store credit'],
        suggestedAction: 'Approve the refund.',
        slaDueAt: new Date(Date.now() + 8 * 60_000),
      },
      messages: [
        {
          id: '1',
          author: 'customer' as const,
          name: 'Ada',
          text: 'I was charged twice for order 1042.',
          at: new Date(Date.now() - 300_000),
        },
        {
          id: '2',
          author: 'system' as const,
          text: 'Conversation handed to you by AI',
          at: new Date(Date.now() - 240_000),
        },
      ],
    }),
    template: `<div class="flex max-w-xl flex-col gap-3">
      <PAlert color="warning" variant="subtle" icon="i-lucide-hand" title="A conversation needs you" description="The AI handed it over because the customer asked for a refund." />
      <PHandoffPacketCard :packet="packet" :announce-on-show="false" @take-over="owner = 'me'" @hand-back="owner = 'ai'" />
      <div class="h-56 rounded-md border border-default"><PChatThread :messages="messages" /></div>
      <PComposer v-model="text" v-model:mode="mode" :owner="owner" @take-over="owner = 'me'" />
    </div>`,
  }),
}

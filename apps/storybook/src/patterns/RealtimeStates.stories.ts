import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PChatThread, PConnectionBanner } from '@brewflocktechnologies-ui/ui-kit'

/** Pattern: realtime states. Typing, delivery and read, reconnecting, offline and stale data. */
const meta = {
  title: 'Patterns/Realtime states',
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
} satisfies Meta
export default meta
type Story = StoryObj

const m = (
  id: string,
  status: 'sending' | 'sent' | 'delivered' | 'read' | 'failed',
  minutes: number,
) => ({
  id,
  author: 'agent' as const,
  text: `A message that is ${status}`,
  at: new Date(Date.now() - minutes * 60_000),
  status,
})

export const TypingDeliveryAndConnection: Story = {
  render: () => ({
    components: { PChatThread, PConnectionBanner },
    setup: () => ({
      messages: [
        m('1', 'read', 6),
        m('2', 'delivered', 5),
        m('3', 'sent', 4),
        m('4', 'sending', 3),
        m('5', 'failed', 2),
      ],
    }),
    template: `<div class="flex max-w-xl flex-col gap-3">
      <PConnectionBanner state="reconnecting" />
      <PConnectionBanner state="offline" />
      <div class="h-72 rounded-md border border-default"><PChatThread :messages="messages" typing="Ada" /></div>
    </div>`,
  }),
}

import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { PChatThread, PComposer } from '@brewflocktechnologies-ui/ui-kit'

/** Pattern: private notes versus replies. The composer and the bubbles make the difference unmissable. */
const meta = {
  title: 'Patterns/Notes versus replies',
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
} satisfies Meta
export default meta
type Story = StoryObj

export const ComposerAndThread: Story = {
  render: () => ({
    components: { PChatThread, PComposer },
    setup: () => ({
      replyText: ref('I have refunded the second charge.'),
      noteText: ref('Customer has had three refunds this month.'),
      replyMode: ref<'reply' | 'note'>('reply'),
      noteMode: ref<'reply' | 'note'>('note'),
      messages: [
        {
          id: '1',
          author: 'customer' as const,
          name: 'Ada',
          text: 'I was charged twice.',
          at: new Date(Date.now() - 600_000),
        },
        {
          id: '2',
          author: 'note' as const,
          text: 'VIP customer. Be generous.',
          at: new Date(Date.now() - 300_000),
        },
        {
          id: '3',
          author: 'agent' as const,
          text: 'Looking at it now.',
          at: new Date(Date.now() - 200_000),
          status: 'read' as const,
        },
      ],
    }),
    template: `<div class="grid max-w-3xl gap-4 sm:grid-cols-2">
      <div class="h-72 rounded-md border border-default sm:col-span-2"><PChatThread :messages="messages" /></div>
      <PComposer v-model="replyText" v-model:mode="replyMode" />
      <PComposer v-model="noteText" v-model:mode="noteMode" />
    </div>`,
  }),
}

import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { PChatThread, PComposer, POwnerBadge } from '@brewflocktechnologies-ui/ui-kit'

/**
 * Pattern: conversation ownership. Who has the conversation shows in the badge, the thread header and the
 * composer, always by label and icon as well as colour.
 */
const meta = {
  title: 'Patterns/Conversation ownership',
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
} satisfies Meta
export default meta
type Story = StoryObj

const owners = [
  { owner: 'ai', name: undefined },
  { owner: 'queue', name: undefined },
  { owner: 'me', name: undefined },
  { owner: 'teammate', name: 'Grace H.' },
] as const

const at = (m: number) => new Date(Date.now() - m * 60_000)

export const ThreadHeaderAndComposerPerOwner: Story = {
  render: () => ({
    components: { POwnerBadge, PChatThread, PComposer },
    setup: () => ({
      owners,
      text: ref(''),
      mode: ref<'reply' | 'note'>('reply'),
      messages: [
        {
          id: '1',
          author: 'customer' as const,
          name: 'Ada',
          text: 'Hi, I was charged twice.',
          at: at(5),
        },
        { id: '2', author: 'ai' as const, text: 'I can see two charges.', at: at(4) },
      ],
    }),
    template: `<div class="grid gap-6 lg:grid-cols-2">
      <section v-for="o in owners" :key="o.owner" class="flex h-80 flex-col rounded-md border border-default" :data-owner-section="o.owner">
        <header class="flex items-center gap-2 border-b border-default p-3">
          <h3 class="text-sm font-semibold text-highlighted">Ada Lovelace</h3>
          <POwnerBadge :owner="o.owner" :name="o.name" />
        </header>
        <div class="min-h-0 flex-1"><PChatThread :messages="messages" /></div>
        <div class="p-2"><PComposer v-model="text" v-model:mode="mode" :owner="o.owner" :owner-name="o.name" /></div>
      </section>
    </div>`,
  }),
}

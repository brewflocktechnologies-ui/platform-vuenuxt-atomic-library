import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PConversationListItem } from './index'

const meta = {
  title: 'Components/Molecules/ConversationListItem',
  component: PConversationListItem,
  tags: ['autodocs', 'lifecycle:beta'],
  args: {
    contactName: 'Ada Lovelace',
    preview: 'I was charged twice for my order',
    lastAt: new Date('2026-12-14T09:50:00Z'),
    owner: 'ai',
  },
  decorators: [() => ({ template: '<div class="max-w-md"><story /></div>' })],
} satisfies Meta<typeof PConversationListItem>

export default meta
type Story = StoryObj<typeof meta>

const render: Story['render'] = (args) => ({
  components: { PConversationListItem },
  setup: () => ({ args }),
  template: '<PConversationListItem v-bind="args" />',
})

export const Default: Story = { render }
export const Selected: Story = { render, args: { selected: true } }
export const Unread: Story = { render, args: { unread: 3, owner: 'queue' } }
export const WithSla: Story = {
  render,
  args: { owner: 'me', slaDueAt: new Date(Date.now() + 3 * 60_000), unread: 1 },
}
export const LongText: Story = {
  render,
  args: {
    contactName: 'A customer with a very long name that keeps going',
    preview: 'A very long message preview that keeps going and going. '.repeat(4),
  },
}
export const Teammate: Story = { render, args: { owner: 'teammate', ownerName: 'Grace H.' } }

/** The "dense but scannable" test: at least 12 rows fit on a 1080p screen in compact density. */
export const TwelveRows: Story = {
  render: () => ({
    components: { PConversationListItem },
    setup: () => ({
      rows: Array.from({ length: 12 }, (_, i) => ({
        contactName: `Customer ${i + 1}`,
        preview: 'I was charged twice for my order',
        lastAt: new Date(Date.now() - (i + 1) * 120_000),
        owner: (['ai', 'queue', 'me', 'teammate'] as const)[i % 4],
        unread: i % 3 === 0 ? i + 1 : 0,
      })),
    }),
    template:
      '<div class="max-w-md" data-testid="rows"><PConversationListItem v-for="r in rows" :key="r.contactName" v-bind="r" /></div>',
  }),
}

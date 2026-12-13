import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PThreePaneLayout } from './index'
import { PConversationQueue } from '../../organisms/ConversationQueue'
import { PInboxFilters } from '../../organisms/InboxFilters'

const meta = {
  title: 'Components/Templates/ThreePaneLayout',
  component: PThreePaneLayout,
  tags: ['autodocs', 'lifecycle:alpha', 'visual'],
  args: {},
} satisfies Meta<typeof PThreePaneLayout>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PThreePaneLayout, PInboxFilters, PConversationQueue },
    setup: () => ({ args }),
    template: `<div class="h-96"><PThreePaneLayout v-bind="args"><template #filters><PInboxFilters model-value="open" heading="Inbox" :groups="[{ rows: [{ id: 'open', label: 'All open', count: 0 }] }]" /></template><template #list><PConversationQueue title="All open" :count="0" :items="[]" empty-text="No conversations here" /></template></PThreePaneLayout></div>`,
  }),
}

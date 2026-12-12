import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PChatThread, PContactPanel, PConversationList } from '@brewflocktechnologies-ui/ui-kit'

/** Pattern: empty, loading and error states for each pane. */
const meta = {
  title: 'Patterns/Pane states',
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
} satisfies Meta
export default meta
type Story = StoryObj

export const EveryPaneInEveryState: Story = {
  render: () => ({
    components: { PChatThread, PContactPanel, PConversationList },
    setup: () => ({ states: ['loading', 'empty', 'error'] as const }),
    template: `<div class="flex flex-col gap-6">
      <div v-for="s in states" :key="s" class="grid h-64 gap-3 sm:grid-cols-3" :data-pane-state="s">
        <div class="rounded-md border border-default"><PConversationList :conversations="[]" :state="s" /></div>
        <div class="rounded-md border border-default"><PChatThread :messages="[]" :state="s" /></div>
        <div class="rounded-md border border-default"><PContactPanel :state="s" /></div>
      </div>
    </div>`,
  }),
}

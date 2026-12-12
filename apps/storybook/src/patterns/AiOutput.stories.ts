import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PAiDraftPanel, PMessageBubble } from '@brewflocktechnologies-ui/ui-kit'

/** Pattern: AI output. Labelled, with sources and confidence, streaming, approved, edited or discarded, and an unavailable state. */
const meta = {
  title: 'Patterns/AI output',
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
} satisfies Meta
export default meta
type Story = StoryObj

export const LabelsSourcesAndStates: Story = {
  render: () => ({
    components: { PAiDraftPanel, PMessageBubble },
    setup: () => ({
      drafts: [
        { status: 'streaming' as const, text: 'I can see two charges for order 1042. I have' },
        {
          status: 'ready' as const,
          text: 'I can see two charges for order 1042. I have refunded the second one.',
          sources: ['Order 1042', 'Refund policy'],
          confidence: 0.82,
        },
        { status: 'error' as const, text: '' },
      ],
    }),
    template: `<div class="flex max-w-xl flex-col gap-4">
      <PMessageBubble author="ai" text="I can see two charges. I am passing you to a person." :ai="{ sources: ['Order 1042'], confidence: 0.9 }" />
      <PAiDraftPanel v-for="d in drafts" :key="d.status" :draft="d" />
    </div>`,
  }),
}

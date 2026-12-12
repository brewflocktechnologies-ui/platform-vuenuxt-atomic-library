import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { AiDraft } from '../../types'
import { PAiDraftPanel } from './index'

const meta = {
  title: 'Components/Organisms/AiDraftPanel',
  component: PAiDraftPanel as never,
  tags: ['autodocs', 'lifecycle:beta'],
  decorators: [() => ({ template: '<div class="max-w-xl"><story /></div>' })],
} satisfies Meta

export default meta
type Story = StoryObj

const panel = (draft: AiDraft): Story => ({
  render: () => ({
    components: { PAiDraftPanel },
    setup: () => ({ draft }),
    template: '<PAiDraftPanel :draft="draft" />',
  }),
})

export const Ready: Story = panel({
  status: 'ready',
  text: 'I can see two charges for order 1042. I have refunded the second one. It will reach your account in 5 working days.',
  sources: ['Order 1042', 'Refund policy'],
  confidence: 0.82,
})
export const Streaming: Story = panel({
  status: 'streaming',
  text: 'I can see two charges for order 1042. I have',
})
export const Unavailable: Story = panel({ status: 'error', text: '' })
export const LowConfidence: Story = panel({
  status: 'ready',
  text: 'I am not sure which order you mean. Could you send the order number?',
  confidence: 0.31,
  sources: [],
})

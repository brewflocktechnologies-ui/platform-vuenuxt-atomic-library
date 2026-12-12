import type { Meta, StoryObj } from '@storybook/vue3-vite'
import ColorSwatches from './ColorSwatches.vue'
import TokenTable from './TokenTable.vue'

const meta = {
  title: 'Foundations/Colors',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Semantic, chat and feedback colours. Light and dark values come from the token build.',
      },
    },
  },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

const swatches = (prefixes: string[]): Story => ({
  render: () => ({
    components: { ColorSwatches },
    setup: () => ({ prefixes }),
    template: '<ColorSwatches :prefixes="prefixes" />',
  }),
})

export const Surface: Story = swatches(['color.bg'])
export const Text: Story = swatches(['color.text'])
export const Border: Story = swatches(['color.border'])
export const Feedback: Story = swatches(['color.feedback'])
export const ChatOwners: Story = swatches(['owner'])
export const ChatAuthors: Story = swatches(['author'])
export const ChatStatus: Story = swatches(['presence', 'sla', 'connection'])

export const AllColorTokens: Story = {
  render: () => ({
    components: { TokenTable },
    setup: () => ({ prefixes: ['color', 'owner', 'author', 'presence', 'sla', 'connection'] }),
    template: '<TokenTable :prefixes="prefixes" />',
  }),
}

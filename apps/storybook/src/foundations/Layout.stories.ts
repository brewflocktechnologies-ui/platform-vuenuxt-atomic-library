import type { Meta, StoryObj } from '@storybook/vue3-vite'
import SpacingScale from './SpacingScale.vue'
import TokenTable from './TokenTable.vue'

const meta = { title: 'Foundations/Layout' } satisfies Meta
export default meta
type Story = StoryObj<typeof meta>

const table = (prefixes: string[]): Story => ({
  render: () => ({
    components: { TokenTable },
    setup: () => ({ prefixes }),
    template: '<TokenTable :prefixes="prefixes" />',
  }),
})

export const SpacingPrimitives: Story = {
  render: () => ({ components: { SpacingScale }, template: '<SpacingScale />' }),
}
export const SpaceAndSize: Story = table(['space', 'size'])
export const Radius: Story = table(['radius'])
export const Elevation: Story = table(['elevation'])
export const Motion: Story = table(['motion'])
export const Layers: Story = table(['layer'])
export const Breakpoints: Story = table(['screen'])
export const ComponentTokens: Story = table(['message', 'conversation-row', 'composer'])

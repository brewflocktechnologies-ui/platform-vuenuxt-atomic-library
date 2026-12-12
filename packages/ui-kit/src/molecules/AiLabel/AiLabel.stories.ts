import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PAiLabel } from './index'

const meta = {
  title: 'Components/Molecules/AiLabel',
  component: PAiLabel,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta<typeof PAiLabel>

export default meta
type Story = StoryObj<typeof meta>

const render: Story['render'] = (args) => ({
  components: { PAiLabel },
  setup: () => ({ args }),
  template: '<PAiLabel v-bind="args" />',
})

export const Default: Story = { render }
export const WithSources: Story = { render, args: { sources: ['Refund policy', 'Order 1042'] } }
export const WithConfidence: Story = {
  render,
  args: { sources: ['Refund policy'], confidence: 0.82 },
}

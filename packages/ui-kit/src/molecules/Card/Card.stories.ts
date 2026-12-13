import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PCard } from './index'

const meta = {
  title: 'Components/Molecules/Card',
  component: PCard as never,
  tags: ['autodocs', 'lifecycle:alpha'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: {},
  render: (args) => ({
    components: { PCard },
    setup: () => ({ args }),
    template: '<PCard v-bind="args">Body</PCard>',
  }),
}

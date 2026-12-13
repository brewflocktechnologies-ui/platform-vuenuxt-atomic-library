import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PSlideover } from './index'

const meta = {
  title: 'Components/Organisms/Slideover',
  component: PSlideover as never,
  tags: ['autodocs', 'lifecycle:alpha'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: {},
  render: (args) => ({
    components: { PSlideover },
    setup: () => ({ args }),
    template: '<PSlideover v-bind="args"><button type="button">Open</button></PSlideover>',
  }),
}

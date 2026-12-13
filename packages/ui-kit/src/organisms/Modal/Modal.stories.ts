import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PModal } from './index'

const meta = {
  title: 'Components/Organisms/Modal',
  component: PModal as never,
  tags: ['autodocs', 'lifecycle:alpha'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: {},
  render: (args) => ({
    components: { PModal },
    setup: () => ({ args }),
    template: '<PModal v-bind="args"><button type="button">Open</button></PModal>',
  }),
}

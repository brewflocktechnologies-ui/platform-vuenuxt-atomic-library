import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PPopover } from './index'

const meta = {
  title: 'Components/Atoms/Popover',
  component: PPopover as never,
  tags: ['autodocs', 'lifecycle:alpha'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: {},
  render: (args) => ({
    components: { PPopover },
    setup: () => ({ args }),
    template: '<PPopover v-bind="args"><button type="button">Open</button></PPopover>',
  }),
}

import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PReplyBox } from './index'

const meta = {
  title: 'Components/Molecules/ReplyBox',
  component: PReplyBox,
  tags: ['autodocs', 'lifecycle:alpha', 'visual'],
  args: { recipient: 'Sarah' },
} satisfies Meta<typeof PReplyBox>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PReplyBox },
    setup: () => ({ args }),
    template: `<PReplyBox v-bind="args" />`,
  }),
}

import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PConversationPanel } from './index'
import { PReplyBox } from '../../molecules/ReplyBox'

const meta = {
  title: 'Components/Organisms/ConversationPanel',
  component: PConversationPanel,
  tags: ['autodocs', 'lifecycle:alpha', 'visual'],
  args: {
    threadId: 'sarah',
    name: 'Sarah',
    subtitle: 'Web chat · AI answering',
    messages: [
      { id: '1', side: 'start', author: 'Customer', text: 'I need help with my billing plan.' },
      {
        id: '2',
        side: 'end',
        author: 'AI agent',
        text: 'You can change it in Settings, or I can connect you with our team.',
      },
    ],
  },
} satisfies Meta<typeof PConversationPanel>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PConversationPanel, PReplyBox },
    setup: () => ({ args }),
    template: `<div class="flex h-[480px] flex-col"><PConversationPanel v-bind="args"><template #reply><PReplyBox recipient="Sarah" /></template></PConversationPanel></div>`,
  }),
}

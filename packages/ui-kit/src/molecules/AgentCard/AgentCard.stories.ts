import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PAgentCard } from './index'

const meta = {
  title: 'Components/Molecules/AgentCard',
  component: PAgentCard,
  tags: ['autodocs', 'lifecycle:alpha', 'visual'],
  args: {
    name: 'Triage agent',
    description: 'Sorts new conversations and answers the simple ones.',
    status: 'Active',
    footnote: '142 chats today',
  },
} satisfies Meta<typeof PAgentCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PAgentCard },
    setup: () => ({ args }),
    template: `<PAgentCard v-bind="args"><template #action><PButton variant="link" label="Configure" /></template></PAgentCard>`,
  }),
}

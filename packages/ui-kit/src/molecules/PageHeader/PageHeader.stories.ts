import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PPageHeader } from './index'

const meta = {
  title: 'Components/Molecules/PageHeader',
  component: PPageHeader,
  tags: ['autodocs', 'lifecycle:alpha', 'visual'],
  args: { title: 'AI agents', description: 'Monitor the agents across your workspace.' },
} satisfies Meta<typeof PPageHeader>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PPageHeader },
    setup: () => ({ args }),
    template: `<PPageHeader v-bind="args"><template #actions><PButton label="Create agent" /></template></PPageHeader>`,
  }),
}

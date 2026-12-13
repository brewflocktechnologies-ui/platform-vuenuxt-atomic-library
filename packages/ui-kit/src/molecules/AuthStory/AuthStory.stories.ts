import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PAuthStory } from './index'

const meta = {
  title: 'Components/Molecules/AuthStory',
  component: PAuthStory,
  tags: ['autodocs', 'lifecycle:alpha', 'visual'],
  args: {
    title: ['Meet your AI', 'support team.'],
    lead: 'Triage, human handoff and cited answers in one workspace.',
    stats: [
      { value: '1.2s', note: 'Average reply' },
      { value: '96.8%', note: 'Cited sources' },
    ],
  },
} satisfies Meta<typeof PAuthStory>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PAuthStory },
    setup: () => ({ args }),
    template: `<PAuthStory v-bind="args" />`,
  }),
}

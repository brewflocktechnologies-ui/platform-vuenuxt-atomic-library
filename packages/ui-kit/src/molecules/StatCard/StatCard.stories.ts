import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PStatCard } from './index'

const meta = {
  title: 'Components/Molecules/StatCard',
  component: PStatCard,
  tags: ['autodocs', 'lifecycle:alpha', 'visual'],
  args: { label: 'Resolved by AI', value: '64%' },
} satisfies Meta<typeof PStatCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { label: 'Resolved by AI', value: '64%', note: 'Up 8% this week' },
  render: (args) => ({
    components: { PStatCard },
    setup: () => ({ args }),
    template: '<PStatCard v-bind="args" />',
  }),
}

import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PIdentity } from './index'

const meta = {
  title: 'Components/Molecules/Identity',
  component: PIdentity,
  tags: ['autodocs', 'lifecycle:alpha', 'visual'],
  args: { name: 'Ada Lovelace' },
} satisfies Meta<typeof PIdentity>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { name: 'Ada Lovelace', detail: 'ada@example.com' },
  render: (args) => ({
    components: { PIdentity },
    setup: () => ({ args }),
    template: '<PIdentity v-bind="args" />',
  }),
}

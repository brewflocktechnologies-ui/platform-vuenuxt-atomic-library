import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PSlaTimer } from './index'

const meta = {
  title: 'Components/Molecules/SlaTimer',
  component: PSlaTimer,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta<typeof PSlaTimer>

export default meta
type Story = StoryObj<typeof meta>

const at = (minutes: number) => new Date(Date.now() + minutes * 60_000)

const one = (minutes: number): Story => ({
  args: { dueAt: at(minutes) },
  render: (args) => ({
    components: { PSlaTimer },
    setup: () => ({ args }),
    template: '<PSlaTimer v-bind="args" />',
  }),
})

export const OnTrack: Story = one(20)
export const DueSoon: Story = one(3)
export const Overdue: Story = one(-4)

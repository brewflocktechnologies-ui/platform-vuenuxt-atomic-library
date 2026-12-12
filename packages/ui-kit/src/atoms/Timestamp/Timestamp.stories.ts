import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PTimestamp } from './index'

const meta = {
  title: 'Components/Atoms/Timestamp',
  component: PTimestamp,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta<typeof PTimestamp>

export default meta
type Story = StoryObj<typeof meta>

// A fixed offset from a fixed instant keeps screenshots and docs stable.
const fixed = (secondsAgo: number) => new Date(Date.now() - secondsAgo * 1000)

const one = (args: Record<string, unknown>): Story => ({
  args: args as never,
  render: (a) => ({
    components: { PTimestamp },
    setup: () => ({ a }),
    template: '<PTimestamp v-bind="a" />',
  }),
})

export const Relative: Story = one({ value: fixed(5 * 60) })
export const JustNow: Story = one({ value: fixed(2) })
export const Yesterday: Story = one({ value: fixed(86400 + 3600) })
export const Time: Story = one({ value: new Date('2026-12-14T09:55:00Z'), format: 'time' })
export const DateOnly: Story = one({ value: new Date('2026-12-14T09:55:00Z'), format: 'date' })
export const DateTime: Story = one({ value: new Date('2026-12-14T09:55:00Z'), format: 'datetime' })
export const Missing: Story = one({ value: null })

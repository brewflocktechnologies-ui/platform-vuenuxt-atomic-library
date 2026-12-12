import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PTypingIndicator } from './index'

const meta = {
  title: 'Components/Molecules/TypingIndicator',
  component: PTypingIndicator,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta<typeof PTypingIndicator>

export default meta
type Story = StoryObj<typeof meta>

const render: Story['render'] = (args) => ({
  components: { PTypingIndicator },
  setup: () => ({ args }),
  template: '<PTypingIndicator v-bind="args" />',
})

export const Default: Story = { render }
export const Named: Story = { render, args: { name: 'Ada' } }

import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PIconButton } from './index'

const meta = {
  title: 'Components/Atoms/IconButton',
  component: PIconButton,
  tags: ['autodocs', 'lifecycle:beta'],
  args: { label: 'Send reply', icon: 'i-lucide-send' },
} satisfies Meta<typeof PIconButton>

export default meta
type Story = StoryObj<typeof meta>

const render: Story['render'] = (args) => ({
  components: { PIconButton },
  setup: () => ({ args }),
  template: '<PIconButton v-bind="args" />',
})

export const Default: Story = { render }
export const Primary: Story = { render, args: { color: 'primary', variant: 'solid' } }
export const Small: Story = { render, args: { size: 'xs', label: 'Close', icon: 'i-lucide-x' } }
export const Disabled: Story = { render, args: { disabled: true } }

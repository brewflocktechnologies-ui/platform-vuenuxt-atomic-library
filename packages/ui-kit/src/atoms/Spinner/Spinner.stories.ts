import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PSpinner } from './index'

const meta = {
  title: 'Components/Atoms/Spinner',
  component: PSpinner,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta<typeof PSpinner>

export default meta
type Story = StoryObj<typeof meta>

const render: Story['render'] = (args) => ({
  components: { PSpinner },
  setup: () => ({ args }),
  template: '<PSpinner v-bind="args" />',
})

export const Default: Story = { render }
export const Large: Story = { render, args: { size: 'xl', label: 'Loading conversations' } }

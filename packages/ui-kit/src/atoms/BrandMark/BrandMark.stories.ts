import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PBrandMark } from './index'

const meta = {
  title: 'Components/Atoms/BrandMark',
  component: PBrandMark,
  tags: ['autodocs', 'lifecycle:alpha', 'visual'],
  args: { mark: 'B' },
} satisfies Meta<typeof PBrandMark>

export default meta
type Story = StoryObj<typeof meta>

export const Lockup: Story = {
  args: { mark: 'B', name: 'Brewflock' },
  render: (args) => ({
    components: { PBrandMark },
    setup: () => ({ args }),
    template: '<PBrandMark v-bind="args" />',
  }),
}

export const Pill: Story = {
  args: { mark: '✦', name: 'Brewflock · AI', variant: 'pill' },
  render: (args) => ({
    components: { PBrandMark },
    setup: () => ({ args }),
    template: '<PBrandMark v-bind="args" />',
  }),
}

export const Emblem: Story = {
  args: { mark: '✦', variant: 'emblem' },
  render: (args) => ({
    components: { PBrandMark },
    setup: () => ({ args }),
    template: '<PBrandMark v-bind="args" />',
  }),
}

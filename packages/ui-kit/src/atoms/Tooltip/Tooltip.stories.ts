import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PTooltip } from './index'

const meta = {
  title: 'Components/Atoms/Tooltip',
  component: PTooltip as never,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: { text: 'Help' },
  render: (args) => ({
    components: { PTooltip },
    setup: () => ({ args }),
    template: '<PTooltip v-bind="args"><button type="button">Hover me</button></PTooltip>',
  }),
}

export const WithShortcut: Story = {
  args: { text: 'Send', kbds: ['meta', 'enter'] },
  render: (args) => ({
    components: { PTooltip },
    setup: () => ({ args }),
    template: '<PTooltip v-bind="args"><button type="button">Hover me</button></PTooltip>',
  }),
}

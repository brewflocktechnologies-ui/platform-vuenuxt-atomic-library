import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PLink } from './index'

const meta = {
  title: 'Components/Atoms/Link',
  component: PLink as never,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: { href: '/docs' },
  render: (args) => ({
    components: { PLink },
    setup: () => ({ args }),
    template: '<PLink v-bind="args">Docs</PLink>',
  }),
}

export const External: Story = {
  args: { href: 'https://example.com', target: '_blank' },
  render: (args) => ({
    components: { PLink },
    setup: () => ({ args }),
    template: '<PLink v-bind="args">Docs</PLink>',
  }),
}

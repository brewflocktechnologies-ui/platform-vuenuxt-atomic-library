import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PBreadcrumb } from './index'

const meta = {
  title: 'Components/Molecules/Breadcrumb',
  component: PBreadcrumb as never,
  tags: ['autodocs', 'lifecycle:alpha'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: { items: [{ label: 'Workspace' }, { label: 'AI Agents' }] },
  render: (args) => ({
    components: { PBreadcrumb },
    setup: () => ({ args }),
    template: '<PBreadcrumb v-bind="args" />',
  }),
}

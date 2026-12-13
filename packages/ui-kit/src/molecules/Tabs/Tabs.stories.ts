import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PTabs } from './index'

const meta = {
  title: 'Components/Molecules/Tabs',
  component: PTabs as never,
  tags: ['autodocs', 'lifecycle:alpha'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: {
    items: [
      { label: 'People', value: 'people' },
      { label: 'Teams', value: 'teams' },
      { label: 'Roles', value: 'roles' },
    ],
  },
  render: (args) => ({
    components: { PTabs },
    setup: () => ({ args }),
    template: '<PTabs v-bind="args" />',
  }),
}

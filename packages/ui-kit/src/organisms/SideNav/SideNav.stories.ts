import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PSideNav } from './index'

const meta = {
  title: 'Components/Organisms/SideNav',
  component: PSideNav,
  tags: ['autodocs', 'lifecycle:alpha', 'visual'],
  args: {
    brand: { mark: 'B', name: 'Brewflock' },
    label: 'Workspace',
    sectionLabel: 'PAGES',
    items: [
      { label: 'AI agents', to: '/agents', glyph: 'chat', active: true },
      { label: 'People', to: '/people', glyph: 'people' },
      { label: 'Inbox', to: '/inbox', glyph: 'mail' },
    ],
  },
} satisfies Meta<typeof PSideNav>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PSideNav },
    setup: () => ({ args }),
    template: `<div class="h-96 w-[248px]"><PSideNav v-bind="args" /></div>`,
  }),
}

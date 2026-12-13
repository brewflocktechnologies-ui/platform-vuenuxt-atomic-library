import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PAccountMenu } from './index'

const meta = {
  title: 'Components/Organisms/AccountMenu',
  component: PAccountMenu,
  tags: ['autodocs', 'lifecycle:alpha', 'visual'],
  args: {
    name: 'Ada Lovelace',
    detail: 'Admin · Online',
    status: 'online',
    items: [
      { id: 'status', label: "You're online", hint: 'Go offline', keepOpen: true },
      { id: 'settings', label: 'User settings', divider: true },
      { id: 'logout', label: 'Log out', tone: 'danger' },
    ],
  },
} satisfies Meta<typeof PAccountMenu>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PAccountMenu },
    setup: () => ({ args }),
    template: `<div class="flex w-64 pt-40"><PAccountMenu v-bind="args" /></div>`,
  }),
}

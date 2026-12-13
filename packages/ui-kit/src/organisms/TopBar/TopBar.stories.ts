import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PTopBar } from './index'
import { PThemeToggle } from '../../molecules/ThemeToggle'

const meta = {
  title: 'Components/Organisms/TopBar',
  component: PTopBar,
  tags: ['autodocs', 'lifecycle:alpha', 'visual'],
  args: { crumbs: [{ label: 'Workspace' }, { label: 'Inbox' }] },
} satisfies Meta<typeof PTopBar>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PTopBar, PThemeToggle },
    setup: () => ({ args }),
    template: `<PTopBar v-bind="args"><template #actions><PThemeToggle /></template></PTopBar>`,
  }),
}

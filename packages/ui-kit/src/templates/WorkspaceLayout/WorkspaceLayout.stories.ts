import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PWorkspaceLayout } from './index'
import { PTopBar } from '../../organisms/TopBar'
import { PSideNav } from '../../organisms/SideNav'

const meta = {
  title: 'Components/Templates/WorkspaceLayout',
  component: PWorkspaceLayout,
  tags: ['autodocs', 'lifecycle:alpha', 'visual'],
  args: {},
} satisfies Meta<typeof PWorkspaceLayout>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PWorkspaceLayout, PSideNav, PTopBar },
    setup: () => ({ args }),
    template: `<div class="h-96"><PWorkspaceLayout v-bind="args"><template #sidebar><PSideNav :brand="{ mark: 'B', name: 'Brewflock' }" label="Workspace" :items="[{ label: 'Inbox', to: '/inbox', glyph: 'mail', active: true }]" /></template><template #topbar><PTopBar :crumbs="[{ label: 'Workspace' }, { label: 'Inbox' }]" /></template><p class="p-6">The page goes here.</p></PWorkspaceLayout></div>`,
  }),
}

import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PNavDrawer } from './index'

const meta = {
  title: 'Components/Organisms/NavDrawer',
  component: PNavDrawer,
  tags: ['autodocs', 'lifecycle:alpha', 'visual'],
  args: { title: 'Menu', description: 'Workspace navigation.' },
} satisfies Meta<typeof PNavDrawer>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PNavDrawer },
    setup: () => ({ args }),
    template: `<PNavDrawer v-bind="args"><p class="p-4">Navigation goes here.</p></PNavDrawer>`,
  }),
}

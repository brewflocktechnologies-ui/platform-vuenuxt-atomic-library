import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PThemeToggle } from './index'

const meta = {
  title: 'Components/Molecules/ThemeToggle',
  component: PThemeToggle,
  tags: ['autodocs', 'lifecycle:alpha', 'visual'],
  args: {},
} satisfies Meta<typeof PThemeToggle>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PThemeToggle },
    setup: () => ({ args }),
    template: `<PThemeToggle />`,
  }),
}

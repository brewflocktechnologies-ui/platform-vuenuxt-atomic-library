import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PSplitAuthLayout } from './index'
import { PAuthCard } from '../../organisms/AuthCard'
import { PAuthStory } from '../../molecules/AuthStory'
import { PBrandMark } from '../../atoms/BrandMark'

const meta = {
  title: 'Components/Templates/SplitAuthLayout',
  component: PSplitAuthLayout,
  tags: ['autodocs', 'lifecycle:alpha', 'visual'],
  args: {},
} satisfies Meta<typeof PSplitAuthLayout>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PSplitAuthLayout, PBrandMark, PAuthStory, PAuthCard },
    setup: () => ({ args }),
    template: `<div class="h-[640px]"><PSplitAuthLayout v-bind="args"><template #brand><PBrandMark mark="✦" name="Brewflock" variant="pill" /></template><template #story><PAuthStory :title="['Meet your AI', 'support team.']" lead="Cited answers in one workspace." /></template><PAuthCard mark="✦" title="Welcome back" lead="Sign in to continue." submit-label="Log in" divider-label="Or log in with" :providers="['Google', 'GitHub']" switch-prompt="No account?" switch-label="Sign up" switch-to="/signup" /></PSplitAuthLayout></div>`,
  }),
}

import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PConnectionBanner } from './index'

const meta = {
  title: 'Components/Molecules/ConnectionBanner',
  component: PConnectionBanner,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta<typeof PConnectionBanner>

export default meta
type Story = StoryObj<typeof meta>

const render: Story['render'] = (args) => ({
  components: { PConnectionBanner },
  setup: () => ({ args }),
  template: '<PConnectionBanner v-bind="args" />',
})

export const Reconnecting: Story = { render, args: { state: 'reconnecting' } }
export const Offline: Story = { render, args: { state: 'offline' } }
/** While the connection is live the banner shows nothing, so the story shows a note around it. */
export const Live: Story = {
  args: { state: 'live' },
  render: (args) => ({
    components: { PConnectionBanner },
    setup: () => ({ args }),
    template:
      '<div><PConnectionBanner v-bind="args" /><p class="text-sm text-muted">The banner is hidden while the connection is live.</p></div>',
  }),
}

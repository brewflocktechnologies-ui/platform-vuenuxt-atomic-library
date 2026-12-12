import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { PAgentStatusMenu } from './index'

const meta = {
  title: 'Components/Organisms/AgentStatusMenu',
  component: PAgentStatusMenu as never,
  tags: ['autodocs', 'lifecycle:beta'],
  decorators: [() => ({ template: '<div class="flex justify-end pb-40"><story /></div>' })],
} satisfies Meta

export default meta
type Story = StoryObj

const menu = (initial: 'online' | 'busy' | 'away' | 'offline'): Story => ({
  render: () => ({
    components: { PAgentStatusMenu },
    setup: () => ({ status: ref(initial) }),
    template: '<PAgentStatusMenu v-model="status" />',
  }),
})

export const Online: Story = menu('online')
export const Busy: Story = menu('busy')
export const Away: Story = menu('away')
export const Offline: Story = menu('offline')

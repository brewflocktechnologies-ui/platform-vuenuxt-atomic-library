import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { PAppShell } from './index'

const meta = {
  title: 'Components/Templates/AppShell',
  component: PAppShell,
  tags: ['autodocs', 'lifecycle:beta'],
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj

const navigation = [
  { label: 'Inbox', icon: 'i-lucide-inbox', to: '/inbox', badge: 3, active: true },
  { label: 'Contacts', icon: 'i-lucide-users', to: '/contacts' },
  { label: 'Settings', icon: 'i-lucide-settings', to: '/settings' },
]

const shell = (args: Record<string, unknown>): Story => ({
  render: () => ({
    components: { PAppShell },
    setup: () => ({ args, status: ref('online') }),
    template:
      '<PAppShell v-bind="args" v-model:agent-status="status"><div class="p-6 text-sm text-muted">The page goes here.</div></PAppShell>',
  }),
})

export const Default: Story = shell({ brand: { name: 'Acme Support' }, navigation })
export const Reconnecting: Story = shell({
  brand: { name: 'Acme Support' },
  navigation,
  connection: 'reconnecting',
})
export const Offline: Story = shell({
  brand: { name: 'Acme Support' },
  navigation,
  connection: 'offline',
})

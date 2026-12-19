import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PBadge } from './index'

const meta = {
  title: 'Components/Atoms/Badge',
  component: PBadge as never,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: {},
  render: (args) => ({
    components: { PBadge },
    setup: () => ({ args }),
    template: '<PBadge v-bind="args">Badge</PBadge>',
  }),
}

export const Subtle: Story = {
  args: { color: 'info', variant: 'subtle' },
  render: (args) => ({
    components: { PBadge },
    setup: () => ({ args }),
    template: '<PBadge v-bind="args">Badge</PBadge>',
  }),
}

export const WithIcon: Story = {
  args: { color: 'info', variant: 'subtle', icon: 'i-lucide-bot' },
  render: (args) => ({
    components: { PBadge },
    setup: () => ({ args }),
    template: '<PBadge v-bind="args">Badge</PBadge>',
  }),
}

/** Every colour and variant in one frame, for the tenant matrix. */
export const TenantMatrix: Story = {
  name: 'Tenant matrix',
  tags: ['visual'],
  render: () => ({
    components: { PBadge },
    template: `<div class="flex flex-col gap-3" data-matrix="badge">
      <div v-for="variant in ['solid', 'outline', 'soft', 'subtle']" :key="variant" class="flex flex-wrap items-center gap-2">
        <PBadge v-for="color in ['primary', 'neutral', 'info', 'success', 'warning', 'error']" :key="color" :color="color" :variant="variant">{{ color }}</PBadge>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <PBadge color="info" variant="subtle" icon="i-lucide-bot">With icon</PBadge>
        <PBadge size="sm">Small</PBadge>
        <PBadge size="lg">Large</PBadge>
      </div>
    </div>`,
  }),
}

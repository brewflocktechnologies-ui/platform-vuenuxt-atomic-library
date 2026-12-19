import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PButton } from './index'

const meta = {
  title: 'Components/Atoms/Button',
  component: PButton as never,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta

export default meta
type Story = StoryObj

export const Default: Story = {
  args: { color: 'primary' },
  render: (args) => ({
    components: { PButton },
    setup: () => ({ args }),
    template: '<PButton v-bind="args">Label</PButton>',
  }),
}

export const Outline: Story = {
  args: { variant: 'outline', color: 'neutral' },
  render: (args) => ({
    components: { PButton },
    setup: () => ({ args }),
    template: '<PButton v-bind="args">Label</PButton>',
  }),
}

export const Loading: Story = {
  args: { loading: true },
  render: (args) => ({
    components: { PButton },
    setup: () => ({ args }),
    template: '<PButton v-bind="args">Label</PButton>',
  }),
}

export const WithIcon: Story = {
  args: { icon: 'i-lucide-send' },
  render: (args) => ({
    components: { PButton },
    setup: () => ({ args }),
    template: '<PButton v-bind="args">Label</PButton>',
  }),
}

/**
 * Every state in one frame, for the tenant matrix: the visual spec shows it once for each tenant and mode.
 * Hover is checked by `tests/tenant-matrix.spec.ts`, because a still image cannot hold it.
 */
export const TenantMatrix: Story = {
  name: 'Tenant matrix',
  tags: ['visual'],
  render: () => ({
    components: { PButton },
    mounted() {
      ;(this.$refs.focused as { $el: HTMLElement }).$el.focus()
    },
    template: `<div class="flex flex-col gap-4" data-matrix="button">
      <div v-for="color in ['primary', 'neutral', 'error']" :key="color" class="flex flex-wrap items-center gap-3">
        <PButton v-for="variant in ['solid', 'outline', 'soft', 'subtle', 'ghost', 'link']" :key="variant" :color="color" :variant="variant">{{ variant }}</PButton>
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <PButton ref="focused">Focused</PButton>
        <PButton loading>Loading</PButton>
        <PButton disabled>Disabled</PButton>
        <PButton icon="i-lucide-send">With icon</PButton>
        <PButton trailing-icon="i-lucide-arrow-right" variant="outline">Trailing icon</PButton>
        <PButton size="xs">Extra small</PButton>
        <PButton size="xl">Extra large</PButton>
      </div>
    </div>`,
  }),
}

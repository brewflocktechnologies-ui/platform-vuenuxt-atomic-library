import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, type Component } from 'vue'
import UButton from '@nuxt/ui/components/Button.vue'
import UBadge from '@nuxt/ui/components/Badge.vue'
import UInput from '@nuxt/ui/components/Input.vue'

const meta = {
  title: 'Foundations/Themes',
  parameters: {
    docs: {
      description: {
        component:
          'Use the toolbar: Mode, Density, Direction and Tenant. The Tenant menu applies a compiled demo tenant.',
      },
    },
  },
} satisfies Meta
export default meta

export const Surfaces: StoryObj = {
  render: () => () =>
    h('div', { class: 'grid gap-3 sm:grid-cols-3' }, [
      ...['bg-default', 'bg-muted', 'bg-elevated', 'bg-accented', 'bg-inverted'].map((cls) =>
        h('div', { class: `${cls} rounded-md border border-default p-4 text-sm` }, cls),
      ),
    ]),
}

export const ControlsAtDensity: StoryObj = {
  render: () => () =>
    h('div', { class: 'flex flex-wrap items-center gap-3' }, [
      h(UButton as Component, { size: 'sm' }, () => 'Small'),
      h(UButton as Component, null, () => 'Default'),
      h(UBadge as Component, { color: 'info', variant: 'subtle' }, () => 'Badge'),
      h(UInput as Component, { placeholder: 'Input' }),
    ]),
}

/** Every control that uses the tenant's primary colour. The contrast test runs axe on this story for each theme. */
export const PrimaryComponents: StoryObj = {
  render: () => () =>
    h('div', { class: 'flex flex-wrap items-center gap-3' }, [
      ...['solid', 'outline', 'soft', 'subtle', 'ghost', 'link'].map((variant) =>
        h(UButton as Component, { color: 'primary', variant }, () => variant),
      ),
      h(UBadge as Component, { color: 'primary', variant: 'solid' }, () => 'Solid'),
      h(UBadge as Component, { color: 'primary', variant: 'subtle' }, () => 'Subtle'),
      h('div', { 'data-probe': 'primary', class: 'size-6 rounded-sm bg-primary' }),
    ]),
}

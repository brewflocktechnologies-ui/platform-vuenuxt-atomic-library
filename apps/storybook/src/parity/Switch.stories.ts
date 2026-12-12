import USwitch from '@nuxt/ui/components/Switch.vue'
import { PSwitch } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const opts = { kit: PSwitch, reference: USwitch }

export default {
  title: 'Parity/Components/Switch',
  component: PSwitch as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

export const States = parityStory(opts, {
  cases: [
    { label: 'Notifications' },
    { label: 'Notifications', modelValue: true },
    { label: 'Off', disabled: true },
    { label: 'Loading', loading: true },
    { label: 'Large', size: 'xl', modelValue: true },
    { label: 'Error', color: 'error', modelValue: true },
  ],
  states: ['hover', 'focus'],
})

import UCheckbox from '@nuxt/ui/components/Checkbox.vue'
import { PCheckbox } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const opts = { kit: PCheckbox, reference: UCheckbox }

export default {
  title: 'Parity/Components/Checkbox',
  component: PCheckbox as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

export const States = parityStory(opts, {
  cases: [
    { label: 'Accept' },
    { label: 'Accept', modelValue: true },
    { label: 'Some', modelValue: 'indeterminate' },
    { label: 'Off', disabled: true },
    { label: 'Terms', description: 'You agree to the terms' },
    { label: 'Large', size: 'xl' },
    { label: 'Error', color: 'error', modelValue: true },
  ],
  states: ['hover', 'focus'],
})

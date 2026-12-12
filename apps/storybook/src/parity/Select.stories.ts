import USelectMenu from '@nuxt/ui/components/SelectMenu.vue'
import { PSelect } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const opts = { kit: PSelect, reference: USelectMenu }

export default {
  title: 'Parity/Components/Select',
  component: PSelect as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

export const States = parityStory(opts, {
  cases: [
    {},
    { modelValue: 'Beta' },
    { disabled: true },
    { size: 'xs' },
    { size: 'xl' },
    { variant: 'soft' },
    { color: 'error' },
  ],
  states: ['hover', 'focus'],
  base: { items: ['Alpha', 'Beta', 'Gamma'], placeholder: 'Pick one' },
})

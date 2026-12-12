import UKbd from '@nuxt/ui/components/Kbd.vue'
import { PKbd } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const opts = { kit: PKbd, reference: UKbd }

export default {
  title: 'Parity/Components/Kbd',
  component: PKbd as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

export const Variants = parityStory(opts, {
  matrix: { variant: ['solid', 'outline', 'subtle'], size: ['sm', 'md', 'lg'] },
  base: { value: 'K' },
})

export const Keys = parityStory(opts, {
  cases: [
    { value: 'meta' },
    { value: 'ctrl' },
    { value: 'shift' },
    { value: 'enter' },
    { value: 'esc' },
  ],
})

import UTextarea from '@nuxt/ui/components/Textarea.vue'
import { PTextarea } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const opts = { kit: PTextarea, reference: UTextarea }

export default {
  title: 'Parity/Components/Textarea',
  component: PTextarea as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

export const Variants = parityStory(opts, {
  matrix: { variant: ['outline', 'soft', 'subtle', 'ghost'] },
  states: ['focus'],
  base: { placeholder: 'Write a note' },
})

export const Sizes = parityStory(opts, {
  cases: [
    { rows: 2 },
    { rows: 4 },
    { size: 'xs' },
    { size: 'xl' },
    { disabled: true },
    { modelValue: 'Hello\nworld' },
  ],
  base: { placeholder: 'Write a note' },
})

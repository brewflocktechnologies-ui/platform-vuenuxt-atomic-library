import UInput from '@nuxt/ui/components/Input.vue'
import { PInput } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const opts = { kit: PInput, reference: UInput }

export default {
  title: 'Parity/Components/Input',
  component: PInput as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

export const ColorsAndVariants = parityStory(opts, {
  matrix: {
    color: ['primary', 'neutral', 'error'],
    variant: ['outline', 'soft', 'subtle', 'ghost', 'none'],
  },
  states: ['hover', 'focus'],
  base: { placeholder: 'Search' },
})

export const SizesAndStates = parityStory(opts, {
  cases: [
    { size: 'xs' },
    { size: 'sm' },
    { size: 'md' },
    { size: 'lg' },
    { size: 'xl' },
    { icon: 'i-lucide-search' },
    { loading: true },
    { disabled: true },
    { modelValue: 'Hello' },
    { highlight: true },
  ],
  base: { placeholder: 'Search' },
})

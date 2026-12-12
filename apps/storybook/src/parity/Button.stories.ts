import UButton from '@nuxt/ui/components/Button.vue'
import { PButton } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const colors = ['primary', 'secondary', 'success', 'info', 'warning', 'error', 'neutral']
const variants = ['solid', 'outline', 'soft', 'subtle', 'ghost', 'link']
const sizes = ['xs', 'sm', 'md', 'lg', 'xl']

const opts = { kit: PButton, reference: UButton, label: 'Label' }

export default {
  title: 'Parity/Components/Button',
  component: PButton as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

export const ColorsAndVariants = parityStory(opts, { matrix: { color: colors, variant: variants } })

export const SizesAndVariants = parityStory(opts, { matrix: { size: sizes, variant: variants } })

export const States = parityStory(opts, {
  cases: [
    { loading: true },
    { disabled: true },
    { block: true },
    { color: 'error', loading: true, variant: 'soft' },
    { icon: 'i-lucide-send' },
    { leadingIcon: 'i-lucide-plus', trailingIcon: 'i-lucide-chevron-down' },
    { square: true, icon: 'i-lucide-x', size: 'sm' },
  ],
})

export const Interaction = parityStory(opts, {
  matrix: { color: ['primary', 'neutral', 'error'], variant: ['solid', 'outline', 'ghost'] },
  states: ['hover', 'focus'],
})

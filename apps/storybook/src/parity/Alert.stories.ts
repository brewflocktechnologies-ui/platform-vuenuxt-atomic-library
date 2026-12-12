import UAlert from '@nuxt/ui/components/Alert.vue'
import { PAlert } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const opts = { kit: PAlert, reference: UAlert }

export default {
  title: 'Parity/Components/Alert',
  component: PAlert as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

export const ColorsAndVariants = parityStory(opts, {
  matrix: {
    color: ['primary', 'info', 'success', 'warning', 'error', 'neutral'],
    variant: ['solid', 'outline', 'soft', 'subtle'],
  },
  base: { title: 'Heads up', description: 'Something needs attention.' },
})

export const Options = parityStory(opts, {
  cases: [
    { icon: 'i-lucide-info' },
    { title: 'Only a title' },
    { description: 'Only a description' },
    { orientation: 'horizontal', actions: [{ label: 'Retry' }] },
  ],
  base: { title: 'Heads up', description: 'Something needs attention.' },
})

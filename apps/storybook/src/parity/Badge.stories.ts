import UBadge from '@nuxt/ui/components/Badge.vue'
import { PBadge } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const opts = { kit: PBadge, reference: UBadge, label: 'Badge' }

export default {
  title: 'Parity/Components/Badge',
  component: PBadge as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

export const ColorsAndVariants = parityStory(opts, {
  matrix: {
    color: ['primary', 'secondary', 'success', 'info', 'warning', 'error', 'neutral'],
    variant: ['solid', 'outline', 'soft', 'subtle'],
  },
})

export const Sizes = parityStory(opts, {
  cases: [
    { size: 'xs' },
    { size: 'sm' },
    { size: 'md' },
    { size: 'lg' },
    { size: 'xl' },
    { icon: 'i-lucide-bot', variant: 'subtle', color: 'info' },
  ],
})

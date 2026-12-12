import UIcon from '@nuxt/ui/components/Icon.vue'
import { PIcon } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const opts = { kit: PIcon, reference: UIcon }

export default {
  title: 'Parity/Components/Icon',
  component: PIcon as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

export const Icons = parityStory(opts, {
  cases: [
    { name: 'i-lucide-send' },
    { name: 'i-lucide-bot' },
    { name: 'i-lucide-user' },
    { name: 'i-lucide-x', class: 'size-8' },
    { name: 'i-lucide-loader-circle', class: 'size-6' },
    { name: 'i-lucide-inbox', class: 'size-10 text-muted' },
  ],
})

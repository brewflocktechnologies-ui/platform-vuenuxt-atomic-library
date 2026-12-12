import UAvatar from '@nuxt/ui/components/Avatar.vue'
import { PAvatar } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const opts = { kit: PAvatar, reference: UAvatar }

export default {
  title: 'Parity/Components/Avatar',
  component: PAvatar as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

export const Fallbacks = parityStory(opts, {
  cases: [
    { alt: 'Ada Lovelace' },
    { alt: 'Grace Hopper', size: 'xs' },
    { alt: 'Alan Turing', size: 'xl' },
    { icon: 'i-lucide-user' },
    { text: '+3' },
    { alt: 'Katherine Johnson', size: '3xl' },
  ],
})

import ULink from '@nuxt/ui/components/Link.vue'
import { PLink } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const opts = { kit: PLink, reference: ULink, label: 'Docs' }

export default {
  title: 'Parity/Components/Link',
  component: PLink as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

export const Variants = parityStory(opts, {
  cases: [
    { href: '/docs' },
    { to: '/' },
    { href: 'https://example.com', target: '_blank' },
    { href: '/x', active: true },
    { href: '/x', disabled: true },
    { href: '/x', raw: true },
  ],
  states: ['hover', 'focus'],
})

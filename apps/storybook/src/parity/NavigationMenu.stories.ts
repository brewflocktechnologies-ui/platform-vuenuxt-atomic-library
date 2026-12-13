import UNavigationMenu from '@nuxt/ui/components/NavigationMenu.vue'
import { PNavigationMenu } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const opts = { kit: PNavigationMenu, reference: UNavigationMenu }

export default {
  title: 'Parity/Components/NavigationMenu',
  component: PNavigationMenu as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

export const Default = parityStory(opts, { cases: [{}] })

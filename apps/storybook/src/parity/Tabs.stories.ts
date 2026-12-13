import UTabs from '@nuxt/ui/components/Tabs.vue'
import { PTabs } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const opts = { kit: PTabs, reference: UTabs }

export default {
  title: 'Parity/Components/Tabs',
  component: PTabs as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

export const Default = parityStory(opts, { cases: [{}] })

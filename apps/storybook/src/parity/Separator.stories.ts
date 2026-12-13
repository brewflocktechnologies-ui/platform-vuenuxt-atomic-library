import USeparator from '@nuxt/ui/components/Separator.vue'
import { PSeparator } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const opts = { kit: PSeparator, reference: USeparator }

export default {
  title: 'Parity/Components/Separator',
  component: PSeparator as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

export const Default = parityStory(opts, { cases: [{}] })

import USlideover from '@nuxt/ui/components/Slideover.vue'
import { PSlideover } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const opts = { kit: PSlideover, reference: USlideover, label: { tag: 'button', text: 'Open' } }

export default {
  title: 'Parity/Components/Slideover',
  component: PSlideover as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

export const Default = parityStory(opts, { cases: [{}] })

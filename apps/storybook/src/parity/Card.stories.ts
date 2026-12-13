import UCard from '@nuxt/ui/components/Card.vue'
import { PCard } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const opts = { kit: PCard, reference: UCard, label: 'Body' }

export default {
  title: 'Parity/Components/Card',
  component: PCard as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

export const Default = parityStory(opts, { cases: [{}] })

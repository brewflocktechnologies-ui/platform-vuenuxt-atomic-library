import UChatMessage from '@nuxt/ui/components/ChatMessage.vue'
import { PChatMessage } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const opts = { kit: PChatMessage, reference: UChatMessage }

export default {
  title: 'Parity/Components/ChatMessage',
  component: PChatMessage as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

export const Default = parityStory(opts, { cases: [{}] })

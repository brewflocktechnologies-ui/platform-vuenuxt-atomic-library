import UModal from '@nuxt/ui/components/Modal.vue'
import { PModal } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const opts = { kit: PModal, reference: UModal, label: { tag: 'button', text: 'Open' } }

export default {
  title: 'Parity/Components/Modal',
  component: PModal as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

export const Default = parityStory(opts, { cases: [{}] })

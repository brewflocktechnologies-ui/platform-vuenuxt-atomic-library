import UPopover from '@nuxt/ui/components/Popover.vue'
import { PPopover } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const opts = { kit: PPopover, reference: UPopover, label: { tag: 'button', text: 'Open' } }

export default {
  title: 'Parity/Components/Popover',
  component: PPopover as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

export const Default = parityStory(opts, { cases: [{}] })

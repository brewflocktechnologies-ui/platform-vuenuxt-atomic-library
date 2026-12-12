import UTooltip from '@nuxt/ui/components/Tooltip.vue'
import { PTooltip } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const opts = { kit: PTooltip, reference: UTooltip, label: { tag: 'button', text: 'Hover me' } }

export default {
  title: 'Parity/Components/Tooltip',
  component: PTooltip as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

export const Trigger = parityStory(opts, {
  cases: [
    { text: 'Help' },
    { text: 'Help', delayDuration: 0 },
    { text: 'Send', kbds: ['meta', 'enter'] },
    { text: 'Help', disableClosingTrigger: true },
  ],
  states: ['focus'],
})

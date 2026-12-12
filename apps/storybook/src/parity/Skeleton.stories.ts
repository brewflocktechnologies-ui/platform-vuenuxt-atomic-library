import USkeleton from '@nuxt/ui/components/Skeleton.vue'
import { PSkeleton } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const opts = { kit: PSkeleton, reference: USkeleton }

export default {
  title: 'Parity/Components/Skeleton',
  component: PSkeleton as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

export const Shapes = parityStory(opts, {
  cases: [
    { class: 'h-4 w-32' },
    { class: 'h-4 w-48' },
    { class: 'size-10 rounded-full' },
    { class: 'h-20 w-full' },
  ],
})

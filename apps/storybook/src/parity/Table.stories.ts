import UTable from '@nuxt/ui/components/Table.vue'
import { PTable } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const opts = { kit: PTable as never, reference: UTable as never }

export default {
  title: 'Parity/Components/Table',
  component: PTable as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

export const Default = parityStory(opts, { cases: [{}] })

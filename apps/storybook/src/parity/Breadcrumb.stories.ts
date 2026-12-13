import UBreadcrumb from '@nuxt/ui/components/Breadcrumb.vue'
import { PBreadcrumb } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const opts = { kit: PBreadcrumb, reference: UBreadcrumb }

export default {
  title: 'Parity/Components/Breadcrumb',
  component: PBreadcrumb as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

export const Default = parityStory(opts, { cases: [{}] })

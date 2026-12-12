import UFormField from '@nuxt/ui/components/FormField.vue'
import { PFormField } from '@brewflocktechnologies-ui/ui-kit'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

const opts = { kit: PFormField, reference: UFormField, label: 'Control' }

export default {
  title: 'Parity/Components/FormField',
  component: PFormField as never,
  tags: ['parity', '!autodocs'],
} satisfies Meta

export const States = parityStory(opts, {
  cases: [
    { label: 'Email' },
    { label: 'Email', description: 'We reply to this address', required: true },
    { label: 'Name', hint: 'Optional' },
    { label: 'Name', error: 'Name is required' },
    { label: 'Name', help: 'As on your ID' },
    { label: 'Small', size: 'xs' },
    { label: 'Large', size: 'xl' },
  ],
})

import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PContactPanel } from './index'

const meta = {
  title: 'Components/Organisms/ContactPanel',
  component: PContactPanel as never,
  tags: ['autodocs', 'lifecycle:beta'],
  decorators: [
    () => ({
      template: '<div class="h-[26rem] max-w-sm rounded-md border border-default"><story /></div>',
    }),
  ],
} satisfies Meta

export default meta
type Story = StoryObj

const contact = {
  id: '1',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  phone: '+44 20 7946 0000',
  attributes: { Plan: 'Pro', Country: 'United Kingdom' },
}

const panel = (args: Record<string, unknown>): Story => ({
  render: () => ({
    components: { PContactPanel },
    setup: () => ({ args }),
    template:
      '<PContactPanel v-bind="args"><template #history><p class="text-sm text-muted">Two earlier conversations</p></template><template #notes><p class="text-sm text-muted">No notes yet</p></template></PContactPanel>',
  }),
})

export const Default: Story = panel({ contact })
export const Loading: Story = panel({ state: 'loading' })
export const Empty: Story = panel({ state: 'empty' })
export const Error: Story = panel({ state: 'error' })
export const MinimalContact: Story = panel({
  contact: { id: '2', name: 'A customer with a very long name that keeps going on and on' },
})

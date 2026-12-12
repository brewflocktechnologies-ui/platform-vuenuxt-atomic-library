import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import type { FilterState } from '../../types'
import { PFilterBar } from './index'

const meta = {
  title: 'Components/Organisms/FilterBar',
  component: PFilterBar as never,
  tags: ['autodocs', 'lifecycle:beta'],
  decorators: [() => ({ template: '<div class="max-w-md"><story /></div>' })],
} satisfies Meta

export default meta
type Story = StoryObj

const bar = (initial: FilterState): Story => ({
  render: () => ({
    components: { PFilterBar },
    setup: () => ({ filters: ref(initial) }),
    template: '<PFilterBar v-model="filters" />',
  }),
})

export const Default: Story = bar({ tab: 'mine', search: '', chips: [] })
export const WithFilters: Story = bar({
  tab: 'queue',
  search: 'refund',
  chips: [
    { id: 'unread', label: 'Unread' },
    { id: 'sla', label: 'Due soon' },
  ],
})

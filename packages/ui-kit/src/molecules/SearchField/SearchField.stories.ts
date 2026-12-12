import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { PSearchField } from './index'

const meta = {
  title: 'Components/Molecules/SearchField',
  component: PSearchField,
  tags: ['autodocs', 'lifecycle:beta'],
  decorators: [() => ({ template: '<div class="max-w-md"><story /></div>' })],
} satisfies Meta<typeof PSearchField>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: () => ({
    components: { PSearchField },
    setup: () => ({ text: ref('') }),
    template: '<PSearchField v-model="text" />',
  }),
}

export const WithText: Story = {
  render: () => ({
    components: { PSearchField },
    setup: () => ({ text: ref('refund') }),
    template: '<PSearchField v-model="text" />',
  }),
}

export const CustomLabel: Story = {
  render: () => ({
    components: { PSearchField },
    setup: () => ({ text: ref('') }),
    template:
      '<PSearchField v-model="text" label="Search canned responses" placeholder="Search replies" hint-key="" />',
  }),
}

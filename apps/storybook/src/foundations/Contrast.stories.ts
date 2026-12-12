import type { Meta, StoryObj } from '@storybook/vue3-vite'
import ContrastTable from './ContrastTable.vue'

const meta = { title: 'Foundations/Contrast' } satisfies Meta
export default meta

export const NuxtUiDefaults: StoryObj = {
  render: () => ({ components: { ContrastTable }, template: '<ContrastTable />' }),
}

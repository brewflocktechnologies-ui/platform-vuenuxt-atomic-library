import type { Meta, StoryObj } from '@storybook/vue3-vite'
import TypeScale from './TypeScale.vue'

const meta = { title: 'Foundations/Typography' } satisfies Meta
export default meta

export const Scale: StoryObj = {
  render: () => ({ components: { TypeScale }, template: '<TypeScale />' }),
}

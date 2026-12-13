import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PGlyph } from './index'

const meta = {
  title: 'Components/Atoms/Glyph',
  component: PGlyph,
  tags: ['autodocs', 'lifecycle:alpha', 'visual'],
  args: { name: 'chat' },
} satisfies Meta<typeof PGlyph>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { name: 'chat' },
  render: (args) => ({
    components: { PGlyph },
    setup: () => ({ args }),
    template: '<PGlyph v-bind="args" />',
  }),
}

export const Large: Story = {
  args: { name: 'people', size: 32 },
  render: (args) => ({
    components: { PGlyph },
    setup: () => ({ args }),
    template: '<PGlyph v-bind="args" />',
  }),
}

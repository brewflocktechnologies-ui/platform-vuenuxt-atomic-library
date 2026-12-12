import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { useShortcuts } from '../../composables/useShortcuts'
import { PShortcutSheet } from './index'

const meta = {
  title: 'Components/Organisms/ShortcutSheet',
  component: PShortcutSheet as never,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta

export default meta
type Story = StoryObj

const noop = () => undefined

export const Open: Story = {
  render: () => ({
    components: { PShortcutSheet },
    setup() {
      useShortcuts([
        { keys: 'j', description: 'Next conversation', scope: 'Conversations', handler: noop },
        { keys: 'k', description: 'Previous conversation', scope: 'Conversations', handler: noop },
        { keys: 'Mod+k', description: 'Open the command palette', scope: 'Global', handler: noop },
        { keys: 'Enter', description: 'Send the reply', scope: 'Composer', handler: noop },
        { keys: 'Shift+Enter', description: 'Insert a new line', scope: 'Composer', handler: noop },
        { keys: '/', description: 'Search conversations', scope: 'Global', handler: noop },
      ])
      return { open: ref(true) }
    },
    template:
      '<div><p class="text-sm text-muted">Press ? to open</p><PShortcutSheet v-model:open="open" /></div>',
  }),
}

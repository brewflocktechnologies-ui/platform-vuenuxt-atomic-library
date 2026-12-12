import UButton from '@nuxt/ui/components/Button.vue'
import { h } from 'vue'
import type { Meta } from '@storybook/vue3-vite'
import { parityStory } from './createParityStories'

// A deliberately different "kit" component: one extra pixel of margin.
const Different = (
  props: Record<string, unknown>,
  { slots }: { slots: Record<string, () => unknown> },
) => h(UButton, { ...props, class: 'ms-px' }, slots)

// The gate's own test expects this story to FAIL the comparison, so it is not tagged `parity`.
export default {
  title: 'Parity/Selftest',
  tags: ['selftest', '!autodocs'],
} satisfies Meta

export const ExpectedToDiffer = parityStory(
  { kit: Different as never, reference: UButton, label: 'Label' },
  { cases: [{ color: 'primary' }] },
)

import type { Meta, StoryObj } from '@storybook/vue3-vite'
import ThemeReviewPage from '../../../playground/src/pages/ThemeReviewPage.vue'

/**
 * Pattern: reviewing an AI-assisted theme. The same screen as the playground's "Theme review" tab, built only
 * from the kit. It runs the engine on a sample package in the page: an agent suggests, the checker accepts,
 * a patch is applied, and the result is validated and compiled. The report comes first and decides; the AI
 * draft is a labelled suggestion. Approval needs a passing report and a decision on every suggestion, and
 * suggestions that need a person are never approved together. Keyboard only. The decision stays on the page.
 */
const meta = {
  title: 'Patterns/Theme review',
  tags: ['!autodocs'],
  parameters: { layout: 'padded' },
} satisfies Meta
export default meta
type Story = StoryObj

export const Review: Story = {
  render: () => ({
    components: { ThemeReviewPage },
    template: '<ThemeReviewPage />',
  }),
}

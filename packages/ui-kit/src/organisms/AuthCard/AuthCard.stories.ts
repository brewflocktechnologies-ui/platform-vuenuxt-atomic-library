import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PAuthCard } from './index'

const meta = {
  title: 'Components/Organisms/AuthCard',
  component: PAuthCard,
  tags: ['autodocs', 'lifecycle:alpha', 'visual'],
  args: {
    mark: '✦',
    title: 'Welcome back',
    lead: 'Sign in to continue.',
    submitLabel: 'Log in',
    dividerLabel: 'Or log in with',
    providers: ['Google', 'GitHub', 'SSO'],
    switchPrompt: "Don't have an account?",
    switchLabel: 'Sign up',
    switchTo: '/signup',
    showOptions: true,
  },
} satisfies Meta<typeof PAuthCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: (args) => ({
    components: { PAuthCard },
    setup: () => ({ args }),
    template: `<div class="max-w-md"><PAuthCard v-bind="args" /></div>`,
  }),
}

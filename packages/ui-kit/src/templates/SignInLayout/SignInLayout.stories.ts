import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PSignInLayout } from './index'

const meta = {
  title: 'Components/Templates/SignInLayout',
  component: PSignInLayout,
  tags: ['autodocs', 'lifecycle:beta'],
  parameters: { layout: 'fullscreen' },
} satisfies Meta

export default meta
type Story = StoryObj

const page = (args: Record<string, unknown>): Story => ({
  render: () => ({
    components: { PSignInLayout },
    setup: () => ({ args }),
    template: '<div class="h-[36rem]"><PSignInLayout v-bind="args" /></div>',
  }),
})

export const Default: Story = page({ brand: { name: 'Acme Support' } })
export const WithSingleSignOn: Story = page({
  brand: { name: 'Acme Support' },
  providers: [{ label: 'Continue with Google', icon: 'i-lucide-globe' }],
})
export const SingleSignOnOnly: Story = page({
  brand: { name: 'Acme Support' },
  password: false,
  providers: [{ label: 'Continue with Okta', icon: 'i-lucide-key-round' }],
})
export const Failed: Story = page({
  brand: { name: 'Acme Support' },
  error: 'We could not sign you in. Check your details and try again.',
})
export const Loading: Story = page({ brand: { name: 'Acme Support' }, loading: true })

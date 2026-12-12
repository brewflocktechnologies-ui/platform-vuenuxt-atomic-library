import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PErrorPage } from './index'

const meta = {
  title: 'Components/Templates/ErrorPage',
  component: PErrorPage,
  tags: ['autodocs', 'lifecycle:beta'],
} satisfies Meta

export default meta
type Story = StoryObj

const page = (status: number): Story => ({
  render: () => ({
    components: { PErrorPage },
    setup: () => ({ status }),
    template: '<PErrorPage :status="status" to="/inbox" />',
  }),
})

export const NotFound: Story = page(404)
export const NoAccess: Story = page(403)
export const ServerError: Story = page(500)

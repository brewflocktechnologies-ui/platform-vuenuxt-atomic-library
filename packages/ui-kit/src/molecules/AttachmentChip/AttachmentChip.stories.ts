import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { PAttachmentChip } from './index'

const meta = {
  title: 'Components/Molecules/AttachmentChip',
  component: PAttachmentChip,
  tags: ['autodocs', 'lifecycle:beta'],
  args: { name: 'receipt.pdf', bytes: 48_200 },
} satisfies Meta<typeof PAttachmentChip>

export default meta
type Story = StoryObj<typeof meta>

const render: Story['render'] = (args) => ({
  components: { PAttachmentChip },
  setup: () => ({ args }),
  template: '<PAttachmentChip v-bind="args" />',
})

export const Default: Story = { render }
export const Removable: Story = { render, args: { removable: true } }
export const Uploading: Story = { render, args: { status: 'uploading', removable: true } }
export const Error: Story = { render, args: { status: 'error', removable: true } }
export const LongName: Story = {
  render,
  args: {
    name: 'a-very-long-file-name-from-a-customer-that-keeps-going-and-going-2026-final-v3.pdf',
  },
}

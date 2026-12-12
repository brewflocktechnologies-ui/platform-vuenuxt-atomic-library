import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import type { CannedResponse } from '../../types'
import { PComposer } from './index'

const meta = {
  title: 'Components/Organisms/Composer',
  component: PComposer as never,
  tags: ['autodocs', 'lifecycle:beta'],
  decorators: [() => ({ template: '<div class="max-w-2xl pt-40"><story /></div>' })],
} satisfies Meta

export default meta
type Story = StoryObj

const canned: CannedResponse[] = [
  {
    id: '1',
    title: 'Refund policy',
    text: 'Refunds take 5 working days to reach your account.',
    shortcut: ['/', 'refund'],
  },
  {
    id: '2',
    title: 'Shipping times',
    text: 'Orders ship within 2 working days.',
    shortcut: ['/', 'shipping'],
  },
  {
    id: '3',
    title: 'Reset password',
    text: 'You can reset your password from the sign-in page.',
    shortcut: ['/', 'reset'],
  },
]

const composer = (initial: {
  owner?: string
  text?: string
  mode?: 'reply' | 'note'
  attachments?: unknown[]
  sending?: boolean
}): Story => ({
  render: () => ({
    components: { PComposer },
    setup: () => ({
      owner: initial.owner ?? 'me',
      text: ref(initial.text ?? ''),
      mode: ref(initial.mode ?? 'reply'),
      attachments: ref(initial.attachments ?? []),
      sending: initial.sending ?? false,
      canned,
    }),
    template:
      '<PComposer v-model="text" v-model:mode="mode" :owner="owner" owner-name="Grace H." :attachments="attachments" :canned="canned" :sending="sending" @send="text = \'\'" @remove-attachment="attachments = attachments.filter((a) => a.id !== $event)" />',
  }),
})

export const Reply: Story = composer({})
export const WithDraft: Story = composer({ text: 'I have refunded the second charge.' })
export const PrivateNote: Story = composer({
  mode: 'note',
  text: 'Customer has had three refunds this month.',
})
export const SavedReplies: Story = composer({ text: '/' })
export const WithAttachments: Story = composer({
  text: 'Receipt attached.',
  attachments: [
    { id: 'a', name: 'receipt.pdf', bytes: 48_200 },
    { id: 'b', name: 'screenshot.png', bytes: 220_000, type: 'image/png' },
  ],
})
export const Sending: Story = composer({ text: 'On it', sending: true })
export const OwnedByAi: Story = composer({ owner: 'ai' })
export const InTheQueue: Story = composer({ owner: 'queue' })
export const OwnedByTeammate: Story = composer({ owner: 'teammate' })

// Sample data for the showcase. Nothing here talks to a server.
import type {
  Attachment,
  CannedResponse,
  ChatMessage,
  ContactSummary,
  ConversationSummary,
  HandoffPacket,
  NavItem,
} from '@brewflocktechnologies-ui/ui-kit'

export const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000)
export const soon = (minutes: number) => new Date(Date.now() + minutes * 60_000)

export const colors = [
  'primary',
  'secondary',
  'success',
  'info',
  'warning',
  'error',
  'neutral',
] as const

export const messages: ChatMessage[] = [
  { id: 'm1', author: 'customer', name: 'Ada', text: 'Hi, I was charged twice.', at: ago(8) },
  {
    id: 'm2',
    author: 'ai',
    text: 'I can see two charges. I am passing you to a person.',
    at: ago(7),
    ai: { sources: ['Order 1042'], confidence: 0.82 },
  },
  { id: 'm3', author: 'system', text: 'Conversation handed to you by AI', at: ago(7) },
  { id: 'm4', author: 'note', name: 'Margaret H.', text: 'Long-time customer.', at: ago(6) },
  { id: 'm5', author: 'agent', text: 'I have refunded it.', at: ago(2), status: 'read' },
]

export const conversations: ConversationSummary[] = [
  {
    id: 'c1',
    contactName: 'Ada Lovelace',
    preview: 'I was charged twice for order 1042.',
    lastAt: ago(8),
    owner: 'ai',
    unread: 2,
    slaDueAt: soon(20),
  },
  {
    id: 'c2',
    contactName: 'Grace Hopper',
    preview: 'Where is my order?',
    lastAt: ago(20),
    owner: 'queue',
    slaDueAt: soon(3),
  },
  {
    id: 'c3',
    contactName: 'Alan Turing',
    preview: 'Can I change my address?',
    lastAt: ago(45),
    owner: 'teammate',
    ownerName: 'Margaret H.',
  },
  { id: 'c4', contactName: 'Katherine J.', preview: 'Thank you.', lastAt: ago(90), owner: 'me' },
]

export const contact: ContactSummary = {
  id: 'c1',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  phone: '+44 20 7946 0000',
  attributes: { Plan: 'Business', Country: 'United Kingdom' },
}

export const packet: HandoffPacket = {
  reason: 'refund',
  summary: 'Customer asked for a refund over $200.',
  customerAsk: 'Refund the second charge for order 1042.',
  attempted: ['Checked the order', 'Offered store credit'],
  suggestedAction: 'Approve the refund.',
  slaDueAt: soon(15),
}

export const canned: CannedResponse[] = [
  { id: 'r1', title: 'Refund policy', text: 'Refunds take 5 days.', shortcut: ['/', 'refund'] },
  { id: 'r2', title: 'Shipping times', text: 'Orders ship in 2 days.', shortcut: ['/', 'ship'] },
]

export const attachments: Attachment[] = [
  { id: 'a1', name: 'invoice-1042.pdf', bytes: 48_213, status: 'idle' },
]

export const navigation: NavItem[] = [
  { label: 'Inbox', icon: 'i-lucide-inbox', badge: 3, active: true },
  { label: 'Settings', icon: 'i-lucide-settings' },
]

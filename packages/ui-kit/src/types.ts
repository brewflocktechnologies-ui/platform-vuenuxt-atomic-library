/**
 * The kit's own view of the data it shows. The dashboard maps its API responses to these, so the kit
 * never depends on the backend's shapes. A breaking change here is a breaking change of the kit.
 */

export type ConversationOwner = 'ai' | 'queue' | 'me' | 'teammate'
export type MessageAuthor = 'customer' | 'ai' | 'agent' | 'system' | 'note'
export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed'
export type HandoffReason =
  'refund' | 'complaint' | 'human-requested' | 'low-confidence' | 'policy' | 'other'
export type PresenceStatus = 'online' | 'busy' | 'away' | 'offline'
export type ConnectionState = 'live' | 'reconnecting' | 'offline'

/** What a pane shows: its content, a loading placeholder, an empty message, or an error with a retry. */
export type PaneState = 'ready' | 'loading' | 'empty' | 'error'

export interface ContactSummary {
  id: string
  name: string
  email?: string
  phone?: string
  avatarUrl?: string
  /** Any other facts to show in the details tab, for example plan or country. */
  attributes?: Record<string, string>
}

export interface ConversationSummary {
  id: string
  contactName: string
  /** The last message, one line. */
  preview: string
  lastAt: Date | string | number
  owner: ConversationOwner
  /** Name of the teammate when `owner` is `teammate`. */
  ownerName?: string
  unread?: number
  /** When a reply is due. */
  slaDueAt?: Date | string | number
}

export interface Attachment {
  id: string
  name: string
  bytes?: number
  type?: string
  url?: string
  status?: 'idle' | 'uploading' | 'error'
}

export interface ChatMessage {
  id: string
  author: MessageAuthor
  text: string
  at: Date | string | number
  /** The author's name, for example the customer's. */
  name?: string
  /** Delivery state, for messages the agent sent. */
  status?: MessageStatus
  /** Sources and confidence of an AI message. */
  ai?: { sources?: string[]; confidence?: number }
  attachments?: Attachment[]
}

export interface HandoffPacket {
  reason: HandoffReason
  /** One or two sentences, plain language: "Customer asked for a refund over $200". */
  summary: string
  /** What the customer wants, in their words. */
  customerAsk?: string
  /** What the AI already tried. */
  attempted?: string[]
  suggestedAction?: string
  slaDueAt?: Date | string | number
}

export interface CannedResponse {
  id: string
  title: string
  text: string
  /** Keys that insert it, for example ['/', 'refund']. The first is the trigger, the rest the name. */
  shortcut?: string[]
}

export interface AiDraft {
  text: string
  /** `streaming` while the AI is still writing, `ready` when it can be sent, `error` when the AI is unavailable. */
  status: 'streaming' | 'ready' | 'error'
  sources?: string[]
  confidence?: number
}

export interface FilterState {
  tab: 'mine' | 'queue' | 'ai' | 'all'
  search: string
  /** Extra filters, for example `{ id: 'unread', label: 'Unread' }`. */
  chips: Array<{ id: string; label: string }>
}

export interface CommandItem {
  id: string
  label: string
  /** Secondary text on the right, for example a customer's name or a status. */
  suffix?: string
  icon?: string
  /** Shortcut keys shown beside it. */
  kbds?: string[]
  onSelect: () => void
}

export interface CommandGroup {
  id: string
  label: string
  items: CommandItem[]
}

export interface NavItem {
  label: string
  icon?: string
  /** A route (`/settings`) or a URL. */
  to?: string
  /** A count, such as unread conversations. */
  badge?: string | number
  /** Marks the current page. */
  active?: boolean
}

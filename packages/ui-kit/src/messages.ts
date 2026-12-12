/**
 * Texts the kit shows by itself. English is built in. An app translates them by passing `messages` to the
 * PlatformUI plugin; any key it leaves out falls back to English.
 * Style: sentence case, no exclamation marks, plain and calm.
 */
export const defaultMessages = {
  // Who owns a conversation
  'owner.ai': 'AI',
  'owner.queue': 'Queue',
  'owner.me': 'You',
  'owner.teammate': 'Teammate',
  // Agent presence
  'presence.online': 'Online',
  'presence.busy': 'Busy',
  'presence.away': 'Away',
  'presence.offline': 'Offline',
  // SLA
  'sla.ok': 'On track',
  'sla.warning': 'Due soon',
  'sla.breached': 'Overdue',
  'sla.remaining': '{time} left',
  'sla.overdue': '{time} overdue',
  'sla.announce.warning': 'Reply due soon',
  'sla.announce.breached': 'Reply is overdue',
  // Messages
  'author.customer': 'Customer',
  'author.ai': 'AI',
  'author.agent': 'Agent',
  'author.system': 'System',
  'author.note': 'Private note',
  'message.status.sending': 'Sending',
  'message.status.sent': 'Sent',
  'message.status.delivered': 'Delivered',
  'message.status.read': 'Read',
  'message.status.failed': 'Not sent',
  'typing.named': '{name} is typing',
  'typing.generic': 'Typing',
  // AI
  'ai.label': 'AI',
  'ai.sources': 'Based on {sources}',
  'ai.confidence': 'Confidence {percent}%',
  // Handoff reasons
  'handoff.refund': 'Refund request',
  'handoff.complaint': 'Complaint',
  'handoff.human-requested': 'Asked for a person',
  'handoff.low-confidence': 'AI was unsure',
  'handoff.policy': 'Needs a policy decision',
  'handoff.other': 'Other',
  // Controls
  'attachment.remove': 'Remove {name}',
  'search.label': 'Search',
  'search.placeholder': 'Search conversations',
  'search.clear': 'Clear search',
  'conversation.unread': '{count} unread',
  // Connection
  'connection.live': 'Back online',
  'connection.reconnecting': 'Reconnecting. New messages may be delayed.',
  'connection.offline': 'You are offline. Messages will not send until you reconnect.',
  // Empty states
  'empty.no-conversations.title': 'No conversations yet',
  'empty.no-conversations.description': 'New conversations will appear here.',
  'empty.no-selection.title': 'Select a conversation',
  'empty.no-selection.description': 'Choose one from the list to read it.',
  'empty.no-results.title': 'No results',
  'empty.no-results.description': 'Try a different search or clear the filters.',
  'empty.error.title': 'Something went wrong',
  'empty.error.description': 'Try again. If it keeps happening, tell your admin.',
} as const

export type MessageKey = keyof typeof defaultMessages

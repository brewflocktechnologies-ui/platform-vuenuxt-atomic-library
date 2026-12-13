export interface NotificationEntry {
  id: string
  title: string
  /** When and where it came from, already written, for example "2m ago · Inbox". */
  detail: string
  unread?: boolean
}

export interface PanelMessage {
  id: string
  /** `start` is the other person, `end` is your side. */
  side: 'start' | 'end'
  /** Who wrote it, for screen readers. */
  author: string
  text: string
}

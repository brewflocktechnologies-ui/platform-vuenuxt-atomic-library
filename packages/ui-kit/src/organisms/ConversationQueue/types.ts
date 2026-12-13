export interface QueueItem {
  id: string
  /** Where the conversation is. */
  to: string
  name: string
  /** How long ago the last message arrived, already written, for example "2m". */
  age: string
  preview: string
  /** The conversation's state in words. */
  status: string
  tone?: 'primary' | 'warning'
  /** Draws the state more strongly, for something happening now. */
  strong?: boolean
}

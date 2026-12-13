export interface InboxFilterGroup {
  /** A small heading over the group. */
  label?: string
  rows: Array<{
    id: string
    label: string
    count?: number
    /** Draws the count bold. */
    strong?: boolean
  }>
}

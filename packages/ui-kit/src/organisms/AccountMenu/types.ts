export interface AccountMenuItem {
  id: string
  label: string
  /** A second, stronger word at the far side, for example "Go offline". */
  hint?: string
  /** For an action that ends something, such as signing out. */
  tone?: 'default' | 'danger'
  /** Draws a line above the item. */
  divider?: boolean
  /** Leaves the menu open after the item is chosen. */
  keepOpen?: boolean
}

import type { GlyphName } from '../../atoms/Glyph'

export interface SideNavItem {
  label: string
  to: string
  glyph: GlyphName
  /** Marks the current page. */
  active?: boolean
}

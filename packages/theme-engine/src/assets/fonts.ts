/**
 * Font families a tenant may name without uploading a file. These are common families the platform serves itself
 * or that every device has. Step 03 adds uploaded fonts; they are approved by their licence instead.
 */
export const APPROVED_FONT_FAMILIES: readonly string[] = [
  'Arial',
  'Courier New',
  'DM Sans',
  'Fira Code',
  'Fira Sans',
  'Georgia',
  'Helvetica',
  'IBM Plex Mono',
  'IBM Plex Sans',
  'Inter',
  'JetBrains Mono',
  'Lato',
  'Merriweather',
  'Montserrat',
  'Noto Sans',
  'Noto Serif',
  'Open Sans',
  'Playfair Display',
  'Poppins',
  'Public Sans',
  'Roboto',
  'Source Sans 3',
  'Source Serif 4',
  'Tahoma',
  'Times New Roman',
  'Trebuchet MS',
  'Verdana',
  'Work Sans',
]

/** CSS generic families and system stacks. Always allowed. */
export const GENERIC_FONT_FAMILIES: readonly string[] = [
  'cursive',
  'fantasy',
  'monospace',
  'sans-serif',
  'serif',
  'system-ui',
  'ui-monospace',
  'ui-rounded',
  'ui-sans-serif',
  'ui-serif',
]

export const isApprovedFontFamily = (name: string): boolean =>
  GENERIC_FONT_FAMILIES.includes(name) || APPROVED_FONT_FAMILIES.includes(name)

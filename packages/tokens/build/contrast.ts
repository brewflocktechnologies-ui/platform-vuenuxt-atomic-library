import { converter, formatHex, wcagContrast } from 'culori'

const toRgb = converter('rgb')

/** WCAG 2.x contrast ratio between two opaque colours (hex or any CSS colour string). */
export const ratio = (a: string, b: string): number => wcagContrast(a, b)

/** Composites `fg` at `alpha` over the opaque `bg` in sRGB, as a browser does. Returns #rrggbb. */
export function blend(fg: string, alpha: number, bg: string): string {
  const f = toRgb(fg)
  const b = toRgb(bg)
  if (!f || !b) throw new Error(`Cannot blend ${fg} over ${bg}`)
  const mix = (x: number, y: number) => x * alpha + y * (1 - alpha)
  return formatHex({ mode: 'rgb', r: mix(f.r, b.r), g: mix(f.g, b.g), b: mix(f.b, b.b) })
}

export type Mode = 'light' | 'dark'

export interface Pair {
  /** Stable id without the mode, for example `feedback.primary.solid`. */
  id: string
  group: 'text' | 'feedback' | 'boundary' | 'focus'
  /** Plain-language description of where Nuxt UI uses the pair. */
  use: string
  fg: string
  bg: string
  /** 4.5 for text, 3 for UI boundaries and focus indicators. */
  needed: number
  ratio: number
}

/** Hex colour of a token in a mode, with `feedback.primary` optionally replaced by a tenant palette. */
export type ColorOf = (name: string) => string

const FEEDBACK = ['primary', 'secondary', 'success', 'info', 'warning', 'error', 'neutral'] as const

/**
 * The text and UI colour pairs of Nuxt UI's default theme that matter for WCAG 2.2 AA
 * (text 1.4.3, non-text 1.4.11). Decorative separators such as card borders are not included.
 */
export function themePairs(c: ColorOf): Pair[] {
  const out: Pair[] = []
  const add = (
    id: string,
    group: Pair['group'],
    use: string,
    fg: string,
    bg: string,
    needed: number,
  ) => out.push({ id, group, use, fg, bg, needed, ratio: ratio(fg, bg) })

  const page = c('color.bg.default')
  for (const t of ['highlighted', 'default', 'toned', 'muted', 'dimmed']) {
    add(
      `text.${t}/bg.default`,
      'text',
      `text-${t} on the page background`,
      c(`color.text.${t}`),
      page,
      4.5,
    )
  }
  add(
    'text.muted/bg.elevated',
    'text',
    'text-muted on a raised surface',
    c('color.text.muted'),
    c('color.bg.elevated'),
    4.5,
  )
  add(
    'text.muted/bg.muted',
    'text',
    'text-muted on a subtle surface',
    c('color.text.muted'),
    c('color.bg.muted'),
    4.5,
  )

  for (const f of FEEDBACK) {
    const color = c(`color.feedback.${f}`)
    add(
      `feedback.${f}.text`,
      'feedback',
      `${f} text (outline, ghost, link variants)`,
      color,
      page,
      4.5,
    )
    add(
      `feedback.${f}.soft`,
      'feedback',
      `${f} text on its 10% tint (soft and subtle variants)`,
      color,
      blend(color, 0.1, page),
      4.5,
    )
    if (f !== 'neutral') {
      add(
        `feedback.${f}.solid`,
        'feedback',
        `inverted text on a solid ${f} surface`,
        c('color.text.inverted'),
        color,
        4.5,
      )
    }
  }
  add(
    'feedback.neutral.solid',
    'feedback',
    'inverted text on the solid neutral surface',
    c('color.text.inverted'),
    c('color.bg.inverted'),
    4.5,
  )

  add(
    'boundary.input',
    'boundary',
    'input and select outline against the page',
    c('color.border.accented'),
    page,
    3,
  )
  const primary = c('color.feedback.primary')
  add('focus.input', 'focus', 'input focus ring (primary) against the page', primary, page, 3)
  add(
    'focus.button',
    'focus',
    'button focus outline (primary at 25%) against the page',
    blend(primary, 0.25, page),
    page,
    3,
  )
  return out
}

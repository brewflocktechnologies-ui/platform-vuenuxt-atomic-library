import { createStringRule } from '../utils.js'

const PROPS =
  'bg|text|border|ring|ring-offset|fill|stroke|from|via|to|divide|outline|decoration|accent|caret|shadow|placeholder'
const COLORS =
  'slate|gray|zinc|neutral|stone|taupe|mauve|mist|olive|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|primary|secondary|success|info|warning|error'
// A utility such as `bg-red-500` or `hover:text-primary-400/50`. Semantic utilities without a shade stay allowed.
const RE = new RegExp(`(?<![\\w-])(?:[\\w-]+:)*(?:${PROPS})-(?:${COLORS})-\\d{2,3}(?![\\w-])`, 'g')

export default createStringRule({
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow raw Tailwind palette classes (use Nuxt UI semantic utilities).',
    },
    schema: [],
    messages: {
      palette:
        'Raw palette class "{{cls}}". Use a Nuxt UI semantic utility (bg-elevated, text-muted, border-default, bg-primary).',
    },
  },
  check: (text) =>
    [...text.matchAll(RE)].map((m) => ({ messageId: 'palette', data: { cls: m[0] } })),
})

import { createStringRule } from '../utils.js'

// #rgb, #rgba, #rrggbb, #rrggbbaa (not HTML entities such as &#123; or ids such as #app), and colour functions.
const HEX = /(?<![&\w-])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/g
const FN = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/g

export default createStringRule({
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow hard-coded colours (use semantic tokens and Nuxt UI utilities).',
    },
    schema: [],
    messages: {
      color:
        'Hard-coded colour "{{value}}". Use a semantic token (var(--p-color-...)) or a Nuxt UI semantic utility.',
    },
  },
  check(text) {
    const out = []
    for (const m of text.matchAll(HEX)) out.push({ messageId: 'color', data: { value: m[0] } })
    for (const m of text.matchAll(FN))
      out.push({ messageId: 'color', data: { value: m[0] + '...)' } })
    return out
  },
})

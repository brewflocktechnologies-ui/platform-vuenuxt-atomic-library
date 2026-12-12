import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createStringRule } from '../utils.js'

const VAR = /var\(\s*(--p-[a-z0-9-]+)/g

let cached
function defaultTokenVars() {
  if (cached) return cached
  const require = createRequire(import.meta.url)
  const docs = JSON.parse(
    readFileSync(require.resolve('@brewflocktechnologies-ui/ui-tokens/docs.json'), 'utf8'),
  )
  const names = new Set()
  for (const t of docs) {
    if (!t.cssVar) continue // primitives have no CSS variable
    names.add(t.cssVar)
    if (t.type === 'typography') {
      for (const s of [
        'font-family',
        'font-size',
        'font-weight',
        'line-height',
        'letter-spacing',
      ]) {
        names.add(`${t.cssVar}-${s}`)
      }
    }
  }
  cached = names
  return names
}

export default {
  ...createStringRule({
    meta: {
      type: 'problem',
      docs: {
        description: 'Only use --p-* variables that exist as semantic, chat or component tokens.',
      },
      schema: [
        {
          type: 'object',
          properties: { tokens: { type: 'array', items: { type: 'string' } } },
          additionalProperties: false,
        },
      ],
      messages: {
        unknown:
          '"{{name}}" is not a token. Primitives are never emitted; use a semantic, chat or component token (see Foundations in Storybook).',
      },
    },
    check(text, context) {
      const list = context.options[0]?.tokens
      const known = list ? new Set(list) : defaultTokenVars()
      return [...text.matchAll(VAR)]
        .filter((m) => !known.has(m[1]))
        .map((m) => ({ messageId: 'unknown', data: { name: m[1] } }))
    },
  }),
}

import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { compose } from '../utils.js'

/** `{ PName: 'PReplacement' }` for every deprecated component in a components.json document. */
export function deprecatedFrom(doc) {
  const out = {}
  for (const c of doc.components ?? [])
    if (c.lifecycle === 'deprecated') out[c.name] = c.replacedBy ?? 'its replacement'
  return out
}

let cached
/** Deprecated components of the installed kit, from its components.json: `{ PName: 'PReplacement' }`. */
function fromKit() {
  if (cached) return cached
  cached = {}
  try {
    const require = createRequire(import.meta.url)
    const doc = JSON.parse(
      readFileSync(require.resolve('@brewflocktechnologies-ui/ui-kit/components.json'), 'utf8'),
    )
    cached = deprecatedFrom(doc)
  } catch {
    // The kit is not installed (for example while linting the kit's own docs): nothing is deprecated.
  }
  return cached
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow components that the kit has marked as deprecated (read from its components.json).',
    },
    schema: [
      {
        type: 'object',
        properties: { components: { type: 'object', additionalProperties: { type: 'string' } } },
        additionalProperties: false,
      },
    ],
    messages: { deprecated: '<{{name}}> is deprecated. Use <{{replacement}}> instead.' },
  },
  create(context) {
    const map = context.options[0]?.components ?? fromKit()
    return compose(context, {
      VElement(node) {
        const replacement = map[node.rawName]
        if (replacement)
          context.report({
            node,
            messageId: 'deprecated',
            data: { name: node.rawName, replacement },
          })
      },
    })
  },
}

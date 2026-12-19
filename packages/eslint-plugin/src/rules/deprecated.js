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

/**
 * Functions the kit still exports and has deprecated, with what replaces them. They are named here because
 * components.json lists components only. See docs/migration-theme-v2.md.
 */
export const DEPRECATED_FUNCTIONS = {
  applyTenantTheme:
    'compile the preset with the theme engine and give <PThemeProvider> or the Nuxt module the artefact',
  clearTenantTheme:
    'give <PThemeProvider> or the Nuxt module another artefact, and read it with useTheme()',
  useTenantTheme: 'useTheme()',
}

const KIT = '@brewflocktechnologies-ui/ui-kit'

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
        properties: {
          components: { type: 'object', additionalProperties: { type: 'string' } },
          functions: { type: 'object', additionalProperties: { type: 'string' } },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      deprecated: '<{{name}}> is deprecated. Use <{{replacement}}> instead.',
      deprecatedFunction: '{{name}}() is deprecated. Instead, {{replacement}}.',
    },
  },
  create(context) {
    const map = context.options[0]?.components ?? fromKit()
    const functions = context.options[0]?.functions ?? DEPRECATED_FUNCTIONS
    return compose(
      context,
      {
        VElement(node) {
          const replacement = map[node.rawName]
          if (replacement)
            context.report({
              node,
              messageId: 'deprecated',
              data: { name: node.rawName, replacement },
            })
        },
      },
      {
        // An import of a deprecated function from the kit, wherever it is then called.
        ImportDeclaration(node) {
          if (node.source?.value !== KIT) return
          for (const spec of node.specifiers ?? []) {
            const name = spec.type === 'ImportSpecifier' ? spec.imported?.name : undefined
            if (name && Object.hasOwn(functions, name))
              context.report({
                node: spec,
                messageId: 'deprecatedFunction',
                data: { name, replacement: functions[name] },
              })
          }
        },
      },
    )
  },
}

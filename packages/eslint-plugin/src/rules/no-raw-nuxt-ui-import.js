import { basename } from 'node:path'

export default {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow importing @nuxt/ui in app code. Use kit components instead.' },
    schema: [
      {
        type: 'object',
        properties: { allow: { type: 'array', items: { type: 'string' } } },
        additionalProperties: false,
      },
    ],
    messages: {
      raw: 'Do not import "{{source}}" in app code. Use @brewflocktechnologies-ui/ui-kit components. (Allowed only in: {{allowed}}.)',
    },
  },
  create(context) {
    const allowed = context.options[0]?.allow ?? [
      'vite.config.ts',
      'vite.config.js',
      'main.ts',
      'main.js',
    ]
    if (allowed.includes(basename(context.filename))) return {}
    const check = (node) => {
      const source = node.source?.value
      if (typeof source === 'string' && (source === '@nuxt/ui' || source.startsWith('@nuxt/ui/'))) {
        context.report({ node, messageId: 'raw', data: { source, allowed: allowed.join(', ') } })
      }
    }
    return { ImportDeclaration: check, ExportNamedDeclaration: check, ExportAllDeclaration: check }
  },
}

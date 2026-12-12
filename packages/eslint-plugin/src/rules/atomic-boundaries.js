import { layerOf, layerRank, resolveRelative } from '../utils.js'

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Keep atomic layers one-directional: atoms < molecules < organisms < templates.',
    },
    schema: [],
    messages: {
      up: '{{from}} must not import from {{to}} ({{source}}). Imports may only go down: templates > organisms > molecules > atoms.',
    },
  },
  create(context) {
    const from = layerOf(context.filename)
    if (!from) return {}
    const check = (node) => {
      const source = node.source?.value
      if (typeof source !== 'string' || !source.startsWith('.')) return
      const to = layerOf(resolveRelative(context.filename, source))
      if (to && layerRank(to) > layerRank(from)) {
        context.report({ node, messageId: 'up', data: { from, to, source } })
      }
    }
    return { ImportDeclaration: check, ExportNamedDeclaration: check, ExportAllDeclaration: check }
  },
}

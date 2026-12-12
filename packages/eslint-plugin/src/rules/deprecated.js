import { compose } from '../utils.js'

export default {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow components marked as deprecated.' },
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
    const map = context.options[0]?.components ?? {}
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

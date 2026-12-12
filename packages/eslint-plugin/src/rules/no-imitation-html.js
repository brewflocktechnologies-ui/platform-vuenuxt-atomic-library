import { compose } from '../utils.js'

const NATIVE = new Set(['button', 'input', 'textarea', 'select'])

export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'Warn about hand-styled native controls that imitate a kit component.' },
    schema: [],
    messages: {
      imitation:
        'Hand-styled <{{name}}>. Use the kit component (PButton, PInput, PTextarea, PSelect) so it looks exactly like Nuxt UI.',
    },
  },
  create(context) {
    return compose(context, {
      VElement(node) {
        if (!NATIVE.has(node.rawName)) return
        const styled = node.startTag.attributes.some((a) => {
          const name = a.directive ? a.key.argument?.name : a.key.name
          return name === 'class' || name === 'style'
        })
        if (styled) context.report({ node, messageId: 'imitation', data: { name: node.rawName } })
      },
    })
  },
}

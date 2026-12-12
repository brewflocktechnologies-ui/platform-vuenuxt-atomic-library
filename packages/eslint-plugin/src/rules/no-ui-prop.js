import { compose } from '../utils.js'

/** Components the rule applies to: Nuxt UI (U*) and kit (P*) components in PascalCase. */
const COMPONENT = /^(U|P)[A-Z]/

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow the `ui` prop on Nuxt UI and kit components (it changes their look).',
    },
    schema: [],
    messages: {
      noUi: 'Do not pass the `ui` prop to <{{name}}>. Use Nuxt UI props (color, variant, size) and slots, or propose a kit change.',
    },
  },
  create(context) {
    return compose(context, {
      VElement(node) {
        if (!COMPONENT.test(node.rawName)) return
        for (const attr of node.startTag.attributes) {
          const isStatic = !attr.directive && attr.key.name === 'ui'
          const isBound =
            attr.directive && attr.key.name?.name === 'bind' && attr.key.argument?.name === 'ui'
          if (isStatic || isBound) {
            context.report({ node: attr, messageId: 'noUi', data: { name: node.rawName } })
          }
        }
      },
    })
  },
}

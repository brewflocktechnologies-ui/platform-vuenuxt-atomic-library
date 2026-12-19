import { compose } from '../utils.js'

const TEMPLATE_NAME = /^(UTheme|u-theme)$/
const SOURCE = /^@nuxt\/ui\/components\/Theme(\.vue)?$/

export default {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow UTheme. It applies `ui` overrides to a whole subtree, which changes how components look.',
    },
    schema: [],
    messages: {
      utheme:
        "UTheme applies `ui` overrides to a whole subtree. A tenant's look comes from tokens, not from component overrides. Ask the design system owner for an exception.",
    },
  },
  create(context) {
    const importCheck = (node) => {
      const source = node.source?.value
      if (typeof source !== 'string') return
      const named =
        source === '@nuxt/ui' &&
        node.specifiers?.some((s) => s.type === 'ImportSpecifier' && s.imported?.name === 'UTheme')
      if (SOURCE.test(source) || named) context.report({ node, messageId: 'utheme' })
    }
    return compose(
      context,
      {
        VElement(node) {
          if (TEMPLATE_NAME.test(node.rawName)) context.report({ node, messageId: 'utheme' })
        },
      },
      { ImportDeclaration: importCheck },
    )
  },
}

/** Vue functions that create state. Calling one at the top of a module makes one copy shared by everyone. */
const STATE_FUNCTIONS = new Set(['ref', 'shallowRef', 'reactive', 'shallowReactive', 'customRef'])

const isTestOrStory = (filename) => /\.(test|spec|stories)\.[cm]?[jt]s$/.test(filename)

/** Ranges of `<script setup>` blocks. Code there runs once per component, so it is not shared. */
function scriptSetupRanges(context) {
  const fragment = context.sourceCode.parserServices?.getDocumentFragment?.()
  if (!fragment) return []
  const ranges = []
  for (const el of fragment.children) {
    if (el.type !== 'VElement' || el.name !== 'script') continue
    const isSetup = el.startTag.attributes.some((a) => !a.directive && a.key.name === 'setup')
    if (isSetup) ranges.push(el.range)
  }
  return ranges
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow reactive state created at the top level of a module. On a server every request would share it.',
    },
    schema: [],
    messages: {
      shared:
        '`{{name}}()` at the top of a module makes one copy for every user and every request on a server. Create the state per app (provide and inject) or inside a function.',
    },
  },
  create(context) {
    if (isTestOrStory(context.filename)) return {}
    const local = new Map() // local name -> true, for functions imported from vue
    const setupRanges = scriptSetupRanges(context)
    const inSetup = (node) => setupRanges.some(([a, b]) => node.range[0] >= a && node.range[1] <= b)
    return {
      ImportDeclaration(node) {
        if (node.source.value !== 'vue') return
        for (const s of node.specifiers) {
          if (s.type === 'ImportSpecifier' && STATE_FUNCTIONS.has(s.imported.name))
            local.set(s.local.name, s.imported.name)
        }
      },
      CallExpression(node) {
        if (node.callee.type !== 'Identifier' || !local.has(node.callee.name)) return
        // Only a call that runs while the module loads: no function between it and the top of the file.
        for (let p = node.parent; p; p = p.parent) {
          if (
            p.type === 'FunctionDeclaration' ||
            p.type === 'FunctionExpression' ||
            p.type === 'ArrowFunctionExpression' ||
            p.type === 'ClassBody'
          )
            return
        }
        if (inSetup(node)) return
        context.report({ node, messageId: 'shared', data: { name: local.get(node.callee.name) } })
      },
    }
  },
}

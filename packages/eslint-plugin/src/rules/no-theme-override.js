// Keys inside `ui: { ... }` that Nuxt UI documents as app-level settings (not component overrides).
const ALLOWED_UI_KEYS = new Set(['colors', 'icons', 'prefix'])

export default {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Disallow component slot and variant overrides in app.config or the Nuxt UI Vite plugin options.',
    },
    schema: [],
    messages: {
      override:
        'Do not override Nuxt UI components here ("{{key}}"). Only `colors`, `icons` and `prefix` may be set in `ui`.',
    },
  },
  create(context) {
    if (!/(?:^|[\\/])(?:vite|app)\.config\.[cm]?[jt]s$/.test(context.filename)) return {}
    return {
      Property(node) {
        const key = node.key.type === 'Identifier' ? node.key.name : node.key.value
        if (key !== 'ui' || node.value.type !== 'ObjectExpression') return
        for (const p of node.value.properties) {
          if (p.type !== 'Property') continue
          const k = p.key.type === 'Identifier' ? p.key.name : p.key.value
          if (!ALLOWED_UI_KEYS.has(k))
            context.report({ node: p, messageId: 'override', data: { key: k } })
        }
      },
    }
  },
}
